import "server-only";

import { prisma } from "@/lib/db";
import { sendMail } from "@/lib/mailer";
import { notify } from "@/lib/notify";
import type { AutomationTrigger } from "@/generated/prisma/client";
import { generateSchedule } from "@/modules/leasing/schedule";

/**
 * Built-in workflow automations. Event triggers are invoked fire-and-forget
 * from server actions (never let an automation failure break the business
 * operation); LEASE_EXPIRING runs via the scheduled sweep. Every execution
 * is recorded as an AutomationRun.
 */

export type AutomationConfig = {
  daysBefore?: number;
  createRenewal?: boolean;
  autoClose?: boolean;
};

const OPEN_LEAD_STAGES = [
  "NEW",
  "CONTACTED",
  "QUALIFIED",
  "VIEWING",
  "NEGOTIATION",
] as const;

async function getEnabledRule(companyId: string, trigger: AutomationTrigger) {
  return prisma.automationRule.findFirst({
    where: { companyId, trigger, isEnabled: true },
  });
}

async function logRun(entry: {
  companyId: string;
  ruleId?: string;
  trigger: AutomationTrigger;
  status: "SUCCESS" | "SKIPPED" | "FAILED";
  summary: string;
  entityType?: string;
  entityId?: string;
}) {
  try {
    await prisma.automationRun.create({ data: entry });
  } catch (error) {
    console.error("[automation] failed to log run", { entry, error });
  }
}

// ---------------------------------------------------------------
// LEAD_CREATED — round-robin assign to the least-loaded member
// ---------------------------------------------------------------

export async function onLeadCreated(input: {
  companyId: string;
  leadId: string;
  leadTitle: string;
  alreadyAssigned: boolean;
  actorId: string;
}): Promise<void> {
  try {
    const rule = await getEnabledRule(input.companyId, "LEAD_CREATED");
    if (!rule) return;
    if (input.alreadyAssigned) {
      await logRun({
        companyId: input.companyId,
        ruleId: rule.id,
        trigger: "LEAD_CREATED",
        status: "SKIPPED",
        summary: "Lead was assigned manually",
        entityType: "Lead",
        entityId: input.leadId,
      });
      return;
    }

    const [members, loads] = await Promise.all([
      prisma.membership.findMany({
        where: { companyId: input.companyId, status: "ACTIVE" },
        select: { user: { select: { id: true, name: true } } },
      }),
      prisma.lead.groupBy({
        by: ["assignedToId"],
        where: {
          companyId: input.companyId,
          stage: { in: [...OPEN_LEAD_STAGES] },
          assignedToId: { not: null },
        },
        _count: true,
      }),
    ]);
    if (members.length === 0) {
      await logRun({
        companyId: input.companyId,
        ruleId: rule.id,
        trigger: "LEAD_CREATED",
        status: "SKIPPED",
        summary: "No active members to assign to",
        entityType: "Lead",
        entityId: input.leadId,
      });
      return;
    }

    const loadOf = (userId: string) =>
      loads.find((l) => l.assignedToId === userId)?._count ?? 0;
    const assignee = [...members].sort(
      (a, b) => loadOf(a.user.id) - loadOf(b.user.id),
    )[0].user;

    const lead = await prisma.lead.update({
      where: { id: input.leadId },
      data: { assignedToId: assignee.id },
      select: { contactId: true },
    });
    await prisma.activity.create({
      data: {
        companyId: input.companyId,
        leadId: input.leadId,
        contactId: lead.contactId,
        type: "SYSTEM",
        content: `Auto-assigned to ${assignee.name} (least-loaded)`,
      },
    });
    if (assignee.id !== input.actorId) {
      await notify({
        companyId: input.companyId,
        userId: assignee.id,
        type: "lead.assigned",
        title: "Lead auto-assigned to you",
        body: input.leadTitle,
        data: { leadId: input.leadId },
      });
    }
    await logRun({
      companyId: input.companyId,
      ruleId: rule.id,
      trigger: "LEAD_CREATED",
      status: "SUCCESS",
      summary: `Assigned to ${assignee.name}`,
      entityType: "Lead",
      entityId: input.leadId,
    });
  } catch (error) {
    console.error("[automation] LEAD_CREATED failed", error);
    await logRun({
      companyId: input.companyId,
      trigger: "LEAD_CREATED",
      status: "FAILED",
      summary: "Auto-assignment failed — see server logs",
      entityType: "Lead",
      entityId: input.leadId,
    });
  }
}

// ---------------------------------------------------------------
// RENT_RECEIVED — email receipt to tenant, notify managing agent
// ---------------------------------------------------------------

export async function onRentReceived(input: {
  companyId: string;
  paymentId: string;
  actorId: string;
}): Promise<void> {
  try {
    const rule = await getEnabledRule(input.companyId, "RENT_RECEIVED");
    if (!rule) return;

    const payment = await prisma.rentPayment.findFirst({
      where: { id: input.paymentId, companyId: input.companyId },
      include: {
        lease: {
          include: {
            tenant: { select: { firstName: true, lastName: true, email: true } },
            unit: {
              select: {
                unitNumber: true,
                agentId: true,
                building: { select: { name: true, agentId: true } },
              },
            },
            company: { select: { name: true, currency: true } },
          },
        },
      },
    });
    if (!payment) return;
    const { lease } = payment;
    const amount = new Intl.NumberFormat("en", {
      style: "currency",
      currency: lease.company.currency,
      maximumFractionDigits: 0,
    }).format(Number(payment.amount));

    const parts: string[] = [];
    if (lease.tenant.email) {
      const sent = await sendMail({
        to: lease.tenant.email,
        subject: `Payment receipt — ${lease.leaseNumber} installment #${payment.sequence}`,
        text: [
          `Dear ${lease.tenant.firstName},`,
          ``,
          `We received your rent payment of ${amount} for ${lease.unit.building.name} · ${lease.unit.unitNumber} (lease ${lease.leaseNumber}, installment #${payment.sequence}).`,
          payment.reference ? `Reference: ${payment.reference}` : ``,
          ``,
          `Thank you,`,
          lease.company.name,
        ]
          .filter(Boolean)
          .join("\n"),
        html: `<p>Dear ${lease.tenant.firstName},</p><p>We received your rent payment of <strong>${amount}</strong> for ${lease.unit.building.name} · ${lease.unit.unitNumber} (lease ${lease.leaseNumber}, installment #${payment.sequence}).${payment.reference ? ` Reference: ${payment.reference}.` : ""}</p><p>Thank you,<br/>${lease.company.name}</p>`,
      });
      parts.push(sent ? "receipt emailed to tenant" : "receipt email skipped (SMTP off)");
    } else {
      parts.push("no tenant email on file");
    }

    const agentId = lease.unit.agentId ?? lease.unit.building.agentId;
    if (agentId && agentId !== input.actorId) {
      await notify({
        companyId: input.companyId,
        userId: agentId,
        type: "rent.received",
        title: "Rent payment received",
        body: `${lease.leaseNumber} · installment #${payment.sequence} · ${amount}`,
        data: { leaseId: lease.id },
      });
      parts.push("agent notified");
    }

    await logRun({
      companyId: input.companyId,
      ruleId: rule.id,
      trigger: "RENT_RECEIVED",
      status: "SUCCESS",
      summary: parts.join(" · "),
      entityType: "RentPayment",
      entityId: payment.id,
    });
  } catch (error) {
    console.error("[automation] RENT_RECEIVED failed", error);
    await logRun({
      companyId: input.companyId,
      trigger: "RENT_RECEIVED",
      status: "FAILED",
      summary: "Receipt automation failed — see server logs",
      entityType: "RentPayment",
      entityId: input.paymentId,
    });
  }
}

// ---------------------------------------------------------------
// MAINTENANCE_COMPLETED — optional auto-close
// ---------------------------------------------------------------

export async function onMaintenanceCompleted(input: {
  companyId: string;
  ticketId: string;
  actorId: string;
}): Promise<void> {
  try {
    const rule = await getEnabledRule(input.companyId, "MAINTENANCE_COMPLETED");
    if (!rule) return;
    const config = (rule.config ?? {}) as AutomationConfig;
    if (!config.autoClose) {
      await logRun({
        companyId: input.companyId,
        ruleId: rule.id,
        trigger: "MAINTENANCE_COMPLETED",
        status: "SKIPPED",
        summary: "Auto-close disabled in rule settings",
        entityType: "MaintenanceTicket",
        entityId: input.ticketId,
      });
      return;
    }

    const updated = await prisma.maintenanceTicket.updateMany({
      where: {
        id: input.ticketId,
        companyId: input.companyId,
        status: "COMPLETED",
      },
      data: { status: "CLOSED" },
    });
    if (updated.count > 0) {
      await prisma.ticketUpdate.create({
        data: {
          companyId: input.companyId,
          ticketId: input.ticketId,
          isSystem: true,
          content: "Ticket auto-closed by automation",
        },
      });
    }
    await logRun({
      companyId: input.companyId,
      ruleId: rule.id,
      trigger: "MAINTENANCE_COMPLETED",
      status: "SUCCESS",
      summary: "Ticket auto-closed",
      entityType: "MaintenanceTicket",
      entityId: input.ticketId,
    });
  } catch (error) {
    console.error("[automation] MAINTENANCE_COMPLETED failed", error);
    await logRun({
      companyId: input.companyId,
      trigger: "MAINTENANCE_COMPLETED",
      status: "FAILED",
      summary: "Auto-close failed — see server logs",
      entityType: "MaintenanceTicket",
      entityId: input.ticketId,
    });
  }
}

// ---------------------------------------------------------------
// LEASE_EXPIRING — scheduled sweep (server interval / cron / manual)
// ---------------------------------------------------------------

export async function runLeaseExpirySweep(
  companyId?: string,
): Promise<{ processed: number }> {
  const rules = await prisma.automationRule.findMany({
    where: {
      trigger: "LEASE_EXPIRING",
      isEnabled: true,
      ...(companyId ? { companyId } : {}),
    },
  });
  let processed = 0;

  for (const rule of rules) {
    const config = (rule.config ?? {}) as AutomationConfig;
    const daysBefore = Math.min(365, Math.max(1, config.daysBefore ?? 60));
    const now = new Date();
    const edge = new Date(now.getTime() + daysBefore * 24 * 60 * 60 * 1000);

    const leases = await prisma.lease.findMany({
      where: {
        companyId: rule.companyId,
        status: "ACTIVE",
        endDate: { gte: now, lte: edge },
      },
      include: {
        tenant: { select: { firstName: true, lastName: true, email: true } },
        unit: {
          select: {
            unitNumber: true,
            agentId: true,
            building: { select: { name: true, agentId: true } },
          },
        },
        company: { select: { name: true } },
        renewedTo: { select: { id: true } },
      },
      take: 200,
    });

    for (const lease of leases) {
      try {
        // One automation pass per lease — skip if already handled.
        const already = await prisma.automationRun.findFirst({
          where: {
            companyId: rule.companyId,
            trigger: "LEASE_EXPIRING",
            entityId: lease.id,
            status: "SUCCESS",
          },
          select: { id: true },
        });
        if (already) continue;

        const endDateText = lease.endDate.toISOString().slice(0, 10);
        const parts: string[] = [];

        const agentId = lease.unit.agentId ?? lease.unit.building.agentId;
        if (agentId) {
          await notify({
            companyId: rule.companyId,
            userId: agentId,
            type: "lease.expiring",
            title: "Lease expiring soon",
            body: `${lease.leaseNumber} · ${lease.unit.building.name} ${lease.unit.unitNumber} · ends ${endDateText}`,
            data: { leaseId: lease.id },
          });
          parts.push("agent notified");
        }

        if (lease.tenant.email) {
          const sent = await sendMail({
            to: lease.tenant.email,
            subject: `Your lease ${lease.leaseNumber} expires on ${endDateText}`,
            text: `Dear ${lease.tenant.firstName},\n\nYour lease for ${lease.unit.building.name} · ${lease.unit.unitNumber} ends on ${endDateText}. Please contact us to discuss renewal.\n\n${lease.company.name}`,
            html: `<p>Dear ${lease.tenant.firstName},</p><p>Your lease for ${lease.unit.building.name} · ${lease.unit.unitNumber} ends on <strong>${endDateText}</strong>. Please contact us to discuss renewal.</p><p>${lease.company.name}</p>`,
          });
          if (sent) parts.push("tenant emailed");
        }

        if (config.createRenewal && !lease.renewedTo) {
          const created = await createRenewalDraft(rule.companyId, lease.id);
          if (created) parts.push(`renewal draft ${created} created`);
        }

        await logRun({
          companyId: rule.companyId,
          ruleId: rule.id,
          trigger: "LEASE_EXPIRING",
          status: "SUCCESS",
          summary:
            parts.length > 0
              ? `${lease.leaseNumber}: ${parts.join(" · ")}`
              : `${lease.leaseNumber}: nothing to do`,
          entityType: "Lease",
          entityId: lease.id,
        });
        processed++;
      } catch (error) {
        console.error("[automation] LEASE_EXPIRING failed", {
          leaseId: lease.id,
          error,
        });
        await logRun({
          companyId: rule.companyId,
          ruleId: rule.id,
          trigger: "LEASE_EXPIRING",
          status: "FAILED",
          summary: `${lease.leaseNumber}: sweep failed — see server logs`,
          entityType: "Lease",
          entityId: lease.id,
        });
      }
    }
  }
  return { processed };
}

/** Creates a linked renewal draft (same terms, +1 term length). */
async function createRenewalDraft(
  companyId: string,
  leaseId: string,
): Promise<string | null> {
  const source = await prisma.lease.findFirst({
    where: { id: leaseId, companyId },
  });
  if (!source) return null;

  const termMs = source.endDate.getTime() - source.startDate.getTime();
  const startDate = new Date(source.endDate.getTime() + 24 * 60 * 60 * 1000);
  const endDate = new Date(startDate.getTime() + termMs);
  const schedule = generateSchedule(
    startDate,
    endDate,
    Number(source.rentAmount),
    source.paymentFrequency,
  );

  for (let attempt = 0; ; attempt++) {
    const year = new Date().getFullYear();
    const count = await prisma.lease.count({
      where: { companyId, leaseNumber: { startsWith: `L-${year}-` } },
    });
    const leaseNumber = `L-${year}-${String(count + 1).padStart(4, "0")}`;
    try {
      const renewal = await prisma.lease.create({
        data: {
          companyId,
          leaseNumber,
          unitId: source.unitId,
          tenantId: source.tenantId,
          branchId: source.branchId,
          startDate,
          endDate,
          rentAmount: source.rentAmount,
          paymentFrequency: source.paymentFrequency,
          securityDeposit: source.securityDeposit,
          noticePeriodDays: source.noticePeriodDays,
          renewedFromId: source.id,
        },
      });
      await prisma.rentPayment.createMany({
        data: schedule.map((installment) => ({
          companyId,
          leaseId: renewal.id,
          sequence: installment.sequence,
          dueDate: installment.dueDate,
          amount: installment.amount,
        })),
      });
      return renewal.leaseNumber;
    } catch (error) {
      const isUnique =
        typeof error === "object" &&
        error !== null &&
        "code" in error &&
        (error as { code: string }).code === "P2002";
      if (isUnique && attempt < 3) continue;
      throw error;
    }
  }
}
