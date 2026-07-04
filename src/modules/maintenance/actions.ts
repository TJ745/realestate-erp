"use server";

import { revalidatePath } from "next/cache";

import { writeAuditLog } from "@/lib/audit";
import { prisma } from "@/lib/db";
import { notify } from "@/lib/notify";
import { ActionError, createCompanyAction } from "@/lib/safe-action";
import type { TenantDb } from "@/lib/tenant";
import { onMaintenanceCompleted } from "@/modules/automation/engine";
import {
  addTicketUpdateSchema,
  assignTicketSchema,
  cancelTicketSchema,
  closeTicketSchema,
  completeTicketSchema,
  createTicketSchema,
  invoiceTicketSchema,
  rejectTicketSchema,
  ticketIdSchema,
  updateTicketSchema,
} from "@/modules/maintenance/schemas";

function isUniqueViolation(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code: string }).code === "P2002"
  );
}

/** "M-2026-0001" — sequential per company/year; caller retries on P2002. */
async function nextTicketNumber(db: TenantDb): Promise<string> {
  const year = new Date().getFullYear();
  const count = await db.maintenanceTicket.count({
    where: { ticketNumber: { startsWith: `M-${year}-` } },
  });
  return `M-${year}-${String(count + 1).padStart(4, "0")}`;
}

async function systemUpdate(
  db: TenantDb,
  companyId: string,
  ticketId: string,
  userId: string,
  content: string,
) {
  await db.ticketUpdate.create({
    data: { companyId, ticketId, userId, isSystem: true, content },
  });
}

/**
 * Validates location refs and resolves the buildingId from the unit when
 * only a unit was picked. Returns the normalized pair.
 */
async function resolveLocation(
  db: TenantDb,
  input: { buildingId: string | null; unitId: string | null },
): Promise<{ buildingId: string | null; unitId: string | null }> {
  let buildingId = input.buildingId;
  if (input.unitId) {
    const unit = await db.unit.findUnique({
      where: { id: input.unitId },
      select: { id: true, buildingId: true },
    });
    if (!unit) throw new ActionError("Unit not found.");
    if (buildingId && unit.buildingId !== buildingId) {
      throw new ActionError("Unit does not belong to the selected building.");
    }
    buildingId = unit.buildingId;
  } else if (buildingId) {
    const building = await db.building.findUnique({
      where: { id: buildingId },
      select: { id: true },
    });
    if (!building) throw new ActionError("Building not found.");
  }
  return { buildingId, unitId: input.unitId };
}

export const createTicket = createCompanyAction({
  schema: createTicketSchema,
  permission: "maintenance:create",
  handler: async (input, { ctx, db, companyId }) => {
    const location = await resolveLocation(db, input);
    if (input.tenantContactId) {
      const tenant = await db.contact.findUnique({
        where: { id: input.tenantContactId },
        select: { id: true },
      });
      if (!tenant) throw new ActionError("Tenant contact not found.");
    }

    let ticket;
    for (let attempt = 0; ; attempt++) {
      const ticketNumber = await nextTicketNumber(db);
      try {
        ticket = await db.maintenanceTicket.create({
          data: {
            ...input,
            ...location,
            companyId,
            ticketNumber,
            requestedById: ctx.user.id,
          },
        });
        break;
      } catch (error) {
        if (isUniqueViolation(error) && attempt < 3) continue;
        throw error;
      }
    }

    await systemUpdate(db, companyId, ticket.id, ctx.user.id, "Request created");
    await writeAuditLog({
      companyId,
      actorId: ctx.user.id,
      action: "maintenance.create",
      entityType: "MaintenanceTicket",
      entityId: ticket.id,
      after: { ticketNumber: ticket.ticketNumber, title: ticket.title },
    });
    revalidatePath("/maintenance");
    return { id: ticket.id };
  },
});

export const updateTicket = createCompanyAction({
  schema: updateTicketSchema,
  permission: "maintenance:update",
  handler: async ({ id, ...data }, { ctx, db, companyId }) => {
    const ticket = await db.maintenanceTicket.findUnique({ where: { id } });
    if (!ticket) throw new ActionError("Ticket not found.");
    if (ticket.status !== "REQUESTED" && ticket.status !== "APPROVED") {
      throw new ActionError("Only requested or approved tickets can be edited.");
    }
    const location = await resolveLocation(db, data);
    await db.maintenanceTicket.update({
      where: { id },
      data: { ...data, ...location },
    });
    await writeAuditLog({
      companyId,
      actorId: ctx.user.id,
      action: "maintenance.update",
      entityType: "MaintenanceTicket",
      entityId: id,
      before: { title: ticket.title, priority: ticket.priority },
      after: { title: data.title, priority: data.priority },
    });
    revalidatePath("/maintenance");
    revalidatePath(`/maintenance/${id}`);
    return { id };
  },
});

/** Shared guard + transition helper for the simple workflow steps. */
async function transition(options: {
  db: TenantDb;
  companyId: string;
  actorId: string;
  ticketId: string;
  from: string[];
  action: string;
  data: Record<string, unknown>;
  updateText: string;
}) {
  const ticket = await options.db.maintenanceTicket.findUnique({
    where: { id: options.ticketId },
  });
  if (!ticket) throw new ActionError("Ticket not found.");
  if (!options.from.includes(ticket.status)) {
    throw new ActionError(
      `This step isn't available from the ${ticket.status.toLowerCase().replace("_", " ")} state.`,
    );
  }
  await options.db.maintenanceTicket.update({
    where: { id: ticket.id },
    data: options.data,
  });
  await systemUpdate(
    options.db,
    options.companyId,
    ticket.id,
    options.actorId,
    options.updateText,
  );
  await writeAuditLog({
    companyId: options.companyId,
    actorId: options.actorId,
    action: options.action,
    entityType: "MaintenanceTicket",
    entityId: ticket.id,
    before: { status: ticket.status },
    // Dates in the payload aren't valid JSON input — serialize them away.
    after: JSON.parse(JSON.stringify(options.data)),
  });
  revalidatePath("/maintenance");
  revalidatePath(`/maintenance/${ticket.id}`);
  return ticket;
}

export const approveTicket = createCompanyAction({
  schema: ticketIdSchema,
  permission: "maintenance:approve",
  handler: async ({ id }, { ctx, db, companyId }) => {
    await transition({
      db,
      companyId,
      actorId: ctx.user.id,
      ticketId: id,
      from: ["REQUESTED"],
      action: "maintenance.approve",
      data: {
        status: "APPROVED",
        approvedById: ctx.user.id,
        approvedAt: new Date(),
      },
      updateText: "Request approved",
    });
    return { id };
  },
});

export const rejectTicket = createCompanyAction({
  schema: rejectTicketSchema,
  permission: "maintenance:approve",
  handler: async ({ id, reason }, { ctx, db, companyId }) => {
    await transition({
      db,
      companyId,
      actorId: ctx.user.id,
      ticketId: id,
      from: ["REQUESTED"],
      action: "maintenance.reject",
      data: { status: "REJECTED", closedReason: reason },
      updateText: reason ? `Request rejected — ${reason}` : "Request rejected",
    });
    return { id };
  },
});

export const assignTicket = createCompanyAction({
  schema: assignTicketSchema,
  permission: "maintenance:assign",
  handler: async (input, { ctx, db, companyId }) => {
    if (input.assigneeId) {
      const membership = await prisma.membership.findFirst({
        where: { companyId, userId: input.assigneeId, status: "ACTIVE" },
        select: { id: true },
      });
      if (!membership) {
        throw new ActionError("Technician is not an active member.");
      }
    }
    let vendorName: string | null = null;
    if (input.vendorId) {
      const vendor = await db.vendor.findUnique({
        where: { id: input.vendorId },
        select: { name: true, status: true },
      });
      if (!vendor || vendor.status !== "ACTIVE") {
        throw new ActionError("Vendor not found or inactive.");
      }
      vendorName = vendor.name;
    }

    const ticket = await transition({
      db,
      companyId,
      actorId: ctx.user.id,
      ticketId: input.id,
      from: ["APPROVED", "ASSIGNED"],
      action: "maintenance.assign",
      data: {
        status: "ASSIGNED",
        assigneeId: input.assigneeId,
        vendorId: input.vendorId,
        scheduledAt: input.scheduledAt,
      },
      updateText: [
        "Assigned",
        vendorName ? `to vendor ${vendorName}` : null,
        input.scheduledAt
          ? `— scheduled ${input.scheduledAt.toLocaleDateString("en")}`
          : null,
      ]
        .filter(Boolean)
        .join(" "),
    });

    if (input.assigneeId && input.assigneeId !== ctx.user.id) {
      await notify({
        companyId,
        userId: input.assigneeId,
        type: "maintenance.assigned",
        title: "Maintenance job assigned to you",
        body: `${ticket.ticketNumber} — ${ticket.title}`,
        data: { ticketId: ticket.id },
      });
    }
    return { id: input.id };
  },
});

export const startTicket = createCompanyAction({
  schema: ticketIdSchema,
  permission: "maintenance:update",
  handler: async ({ id }, { ctx, db, companyId }) => {
    await transition({
      db,
      companyId,
      actorId: ctx.user.id,
      ticketId: id,
      from: ["ASSIGNED"],
      action: "maintenance.start",
      data: { status: "IN_PROGRESS", startedAt: new Date() },
      updateText: "Work started",
    });
    return { id };
  },
});

export const completeTicket = createCompanyAction({
  schema: completeTicketSchema,
  permission: "maintenance:complete",
  handler: async ({ id, completionNotes }, { ctx, db, companyId }) => {
    const ticket = await transition({
      db,
      companyId,
      actorId: ctx.user.id,
      ticketId: id,
      from: ["ASSIGNED", "IN_PROGRESS"],
      action: "maintenance.complete",
      data: {
        status: "COMPLETED",
        completedAt: new Date(),
        completionNotes,
      },
      updateText: completionNotes
        ? `Work completed — ${completionNotes}`
        : "Work completed",
    });

    // Heads-up for the managing agent (owner portal notifications later).
    let agentId: string | null = null;
    if (ticket.unitId) {
      const unit = await db.unit.findUnique({
        where: { id: ticket.unitId },
        select: { agentId: true, building: { select: { agentId: true } } },
      });
      agentId = unit?.agentId ?? unit?.building.agentId ?? null;
    } else if (ticket.buildingId) {
      const building = await db.building.findUnique({
        where: { id: ticket.buildingId },
        select: { agentId: true },
      });
      agentId = building?.agentId ?? null;
    }
    if (agentId && agentId !== ctx.user.id) {
      await notify({
        companyId,
        userId: agentId,
        type: "maintenance.completed",
        title: "Maintenance job completed",
        body: `${ticket.ticketNumber} — ${ticket.title}`,
        data: { ticketId: ticket.id },
      });
    }
    await onMaintenanceCompleted({
      companyId,
      ticketId: id,
      actorId: ctx.user.id,
    });
    return { id };
  },
});

export const invoiceTicket = createCompanyAction({
  schema: invoiceTicketSchema,
  permission: "maintenance:update",
  handler: async (input, { ctx, db, companyId }) => {
    await transition({
      db,
      companyId,
      actorId: ctx.user.id,
      ticketId: input.id,
      from: ["COMPLETED"],
      action: "maintenance.invoice",
      data: {
        status: "INVOICED",
        invoiceNumber: input.invoiceNumber,
        invoiceAmount: input.invoiceAmount,
        invoicedAt: new Date(),
      },
      updateText: `Invoiced ${input.invoiceAmount}${input.invoiceNumber ? ` (#${input.invoiceNumber})` : ""}`,
    });
    return { id: input.id };
  },
});

export const closeTicket = createCompanyAction({
  schema: closeTicketSchema,
  permission: "maintenance:update",
  handler: async ({ id, vendorRating }, { ctx, db, companyId }) => {
    await transition({
      db,
      companyId,
      actorId: ctx.user.id,
      ticketId: id,
      from: ["COMPLETED", "INVOICED"],
      action: "maintenance.close",
      data: { status: "CLOSED", vendorRating },
      updateText: vendorRating
        ? `Ticket closed — vendor rated ${vendorRating}/5`
        : "Ticket closed",
    });
    return { id };
  },
});

export const cancelTicket = createCompanyAction({
  schema: cancelTicketSchema,
  permission: "maintenance:update",
  handler: async ({ id, reason }, { ctx, db, companyId }) => {
    await transition({
      db,
      companyId,
      actorId: ctx.user.id,
      ticketId: id,
      from: ["REQUESTED", "APPROVED", "ASSIGNED", "IN_PROGRESS"],
      action: "maintenance.cancel",
      data: { status: "CANCELLED", closedReason: reason },
      updateText: reason ? `Cancelled — ${reason}` : "Cancelled",
    });
    return { id };
  },
});

export const addTicketUpdate = createCompanyAction({
  schema: addTicketUpdateSchema,
  permission: "maintenance:update",
  handler: async ({ ticketId, content }, { ctx, db, companyId }) => {
    const ticket = await db.maintenanceTicket.findUnique({
      where: { id: ticketId },
      select: { id: true },
    });
    if (!ticket) throw new ActionError("Ticket not found.");
    const update = await db.ticketUpdate.create({
      data: { companyId, ticketId, userId: ctx.user.id, content },
    });
    revalidatePath(`/maintenance/${ticketId}`);
    return { id: update.id };
  },
});
