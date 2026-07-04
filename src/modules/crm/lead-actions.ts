"use server";

import { revalidatePath } from "next/cache";

import { writeAuditLog } from "@/lib/audit";
import { prisma } from "@/lib/db";
import { notify } from "@/lib/notify";
import { ActionError, createCompanyAction } from "@/lib/safe-action";
import { onLeadCreated } from "@/modules/automation/engine";
import type { TenantDb } from "@/lib/tenant";
import {
  assignLeadSchema,
  createLeadSchema,
  moveLeadStageSchema,
  updateLeadSchema,
} from "@/modules/crm/schemas";

async function assertAssignee(companyId: string, userId: string | null) {
  if (!userId) return;
  const membership = await prisma.membership.findFirst({
    where: { companyId, userId, status: "ACTIVE" },
    select: { id: true },
  });
  if (!membership) throw new ActionError("Assignee is not an active member.");
}

async function assertContact(db: TenantDb, contactId: string) {
  const contact = await db.contact.findUnique({
    where: { id: contactId },
    select: { id: true, status: true },
  });
  if (!contact || contact.status !== "ACTIVE") {
    throw new ActionError("Contact not found or archived.");
  }
}

/** In-app heads-up for the assignee; skipped when self-assigning. */
async function notifyAssignee(input: {
  companyId: string;
  actorId: string;
  assigneeId: string | null;
  leadId: string;
  leadTitle: string;
}) {
  if (!input.assigneeId || input.assigneeId === input.actorId) return;
  await notify({
    companyId: input.companyId,
    userId: input.assigneeId,
    type: "lead.assigned",
    title: "Lead assigned to you",
    body: input.leadTitle,
    data: { leadId: input.leadId },
  });
}

export const createLead = createCompanyAction({
  schema: createLeadSchema,
  permission: "lead:create",
  handler: async (input, { ctx, db, companyId }) => {
    await assertContact(db, input.contactId);
    await assertAssignee(companyId, input.assignedToId);

    const lead = await db.lead.create({
      data: { ...input, companyId, createdById: ctx.user.id },
    });
    await db.activity.create({
      data: {
        companyId,
        leadId: lead.id,
        contactId: lead.contactId,
        userId: ctx.user.id,
        type: "SYSTEM",
        content: "Lead created",
      },
    });
    await notifyAssignee({
      companyId,
      actorId: ctx.user.id,
      assigneeId: lead.assignedToId,
      leadId: lead.id,
      leadTitle: lead.title,
    });
    await writeAuditLog({
      companyId,
      actorId: ctx.user.id,
      action: "lead.create",
      entityType: "Lead",
      entityId: lead.id,
      after: { title: lead.title, stage: lead.stage },
    });
    await onLeadCreated({
      companyId,
      leadId: lead.id,
      leadTitle: lead.title,
      alreadyAssigned: Boolean(lead.assignedToId),
      actorId: ctx.user.id,
    });
    revalidatePath("/leads");
    return { id: lead.id };
  },
});

export const updateLead = createCompanyAction({
  schema: updateLeadSchema,
  permission: "lead:update",
  handler: async ({ id, ...data }, { ctx, db, companyId }) => {
    const before = await db.lead.findUnique({ where: { id } });
    if (!before) throw new ActionError("Lead not found.");
    await assertContact(db, data.contactId);
    await assertAssignee(companyId, data.assignedToId);

    const lead = await db.lead.update({ where: { id }, data });
    await writeAuditLog({
      companyId,
      actorId: ctx.user.id,
      action: "lead.update",
      entityType: "Lead",
      entityId: lead.id,
      before: { title: before.title, priority: before.priority },
      after: { title: lead.title, priority: lead.priority },
    });
    revalidatePath("/leads");
    revalidatePath(`/leads/${id}`);
    return { id: lead.id };
  },
});

export const moveLeadStage = createCompanyAction({
  schema: moveLeadStageSchema,
  permission: "lead:update",
  handler: async (input, { ctx, db, companyId }) => {
    const lead = await db.lead.findUnique({ where: { id: input.id } });
    if (!lead) throw new ActionError("Lead not found.");
    if (lead.stage === input.stage) return { id: lead.id, stage: lead.stage };

    const updated = await db.lead.update({
      where: { id: lead.id },
      data: {
        stage: input.stage,
        stageChangedAt: new Date(),
        lostReason: input.stage === "LOST" ? input.lostReason : null,
      },
    });
    await db.activity.create({
      data: {
        companyId,
        leadId: lead.id,
        contactId: lead.contactId,
        userId: ctx.user.id,
        type: "STAGE_CHANGE",
        content:
          `Stage: ${lead.stage} → ${input.stage}` +
          (input.stage === "LOST" && input.lostReason
            ? ` — ${input.lostReason}`
            : ""),
      },
    });
    await writeAuditLog({
      companyId,
      actorId: ctx.user.id,
      action: "lead.stage_change",
      entityType: "Lead",
      entityId: lead.id,
      before: { stage: lead.stage },
      after: { stage: input.stage, lostReason: input.lostReason },
    });
    revalidatePath("/leads");
    revalidatePath(`/leads/${lead.id}`);
    return { id: updated.id, stage: updated.stage };
  },
});

export const assignLead = createCompanyAction({
  schema: assignLeadSchema,
  permission: "lead:assign",
  handler: async (input, { ctx, db, companyId }) => {
    const lead = await db.lead.findUnique({
      where: { id: input.id },
      include: { assignedTo: { select: { name: true } } },
    });
    if (!lead) throw new ActionError("Lead not found.");
    await assertAssignee(companyId, input.assignedToId);

    const updated = await db.lead.update({
      where: { id: lead.id },
      data: { assignedToId: input.assignedToId },
      include: { assignedTo: { select: { name: true } } },
    });
    await db.activity.create({
      data: {
        companyId,
        leadId: lead.id,
        contactId: lead.contactId,
        userId: ctx.user.id,
        type: "SYSTEM",
        content: updated.assignedTo
          ? `Assigned to ${updated.assignedTo.name}`
          : "Unassigned",
      },
    });
    await notifyAssignee({
      companyId,
      actorId: ctx.user.id,
      assigneeId: input.assignedToId,
      leadId: lead.id,
      leadTitle: lead.title,
    });
    await writeAuditLog({
      companyId,
      actorId: ctx.user.id,
      action: "lead.assign",
      entityType: "Lead",
      entityId: lead.id,
      before: { assignee: lead.assignedTo?.name ?? null },
      after: { assignee: updated.assignedTo?.name ?? null },
    });
    revalidatePath("/leads");
    revalidatePath(`/leads/${lead.id}`);
    return { id: lead.id };
  },
});
