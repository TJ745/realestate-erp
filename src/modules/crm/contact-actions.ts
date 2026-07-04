"use server";

import { revalidatePath } from "next/cache";

import { writeAuditLog } from "@/lib/audit";
import { prisma } from "@/lib/db";
import { ActionError, createCompanyAction } from "@/lib/safe-action";
import {
  archiveContactSchema,
  createContactSchema,
  updateContactSchema,
} from "@/modules/crm/schemas";

/** Assignees must be active members of the company. */
async function assertAssignee(companyId: string, userId: string | null) {
  if (!userId) return;
  const membership = await prisma.membership.findFirst({
    where: { companyId, userId, status: "ACTIVE" },
    select: { id: true },
  });
  if (!membership) throw new ActionError("Assignee is not an active member.");
}

export const createContact = createCompanyAction({
  schema: createContactSchema,
  permission: "contact:create",
  handler: async (input, { ctx, db, companyId }) => {
    await assertAssignee(companyId, input.assignedToId);
    if (input.branchId) {
      const branch = await db.branch.findUnique({
        where: { id: input.branchId },
      });
      if (!branch) throw new ActionError("Selected branch not found.");
    }
    const contact = await db.contact.create({
      data: { ...input, companyId, createdById: ctx.user.id },
    });
    await writeAuditLog({
      companyId,
      actorId: ctx.user.id,
      action: "contact.create",
      entityType: "Contact",
      entityId: contact.id,
      after: { name: `${contact.firstName} ${contact.lastName}` },
    });
    revalidatePath("/contacts");
    return { id: contact.id };
  },
});

export const updateContact = createCompanyAction({
  schema: updateContactSchema,
  permission: "contact:update",
  handler: async ({ id, ...data }, { ctx, db, companyId }) => {
    const before = await db.contact.findUnique({ where: { id } });
    if (!before) throw new ActionError("Contact not found.");
    await assertAssignee(companyId, data.assignedToId);
    if (data.branchId) {
      const branch = await db.branch.findUnique({
        where: { id: data.branchId },
      });
      if (!branch) throw new ActionError("Selected branch not found.");
    }
    const contact = await db.contact.update({ where: { id }, data });
    await writeAuditLog({
      companyId,
      actorId: ctx.user.id,
      action: "contact.update",
      entityType: "Contact",
      entityId: contact.id,
      before: {
        name: `${before.firstName} ${before.lastName}`,
        email: before.email,
        phone: before.phone,
      },
      after: {
        name: `${contact.firstName} ${contact.lastName}`,
        email: contact.email,
        phone: contact.phone,
      },
    });
    revalidatePath("/contacts");
    revalidatePath(`/contacts/${id}`);
    return { id: contact.id };
  },
});

export const setContactArchived = createCompanyAction({
  schema: archiveContactSchema,
  permission: "contact:delete",
  handler: async ({ id, archived }, { ctx, db, companyId }) => {
    const contact = await db.contact.findUnique({ where: { id } });
    if (!contact) throw new ActionError("Contact not found.");
    await db.contact.update({
      where: { id },
      data: { status: archived ? "ARCHIVED" : "ACTIVE" },
    });
    await writeAuditLog({
      companyId,
      actorId: ctx.user.id,
      action: archived ? "contact.archive" : "contact.restore",
      entityType: "Contact",
      entityId: id,
      before: { status: contact.status },
    });
    revalidatePath("/contacts");
    revalidatePath(`/contacts/${id}`);
    return { id };
  },
});
