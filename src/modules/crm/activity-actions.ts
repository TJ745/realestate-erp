"use server";

import { revalidatePath } from "next/cache";

import { AuthorizationError, hasPermission } from "@/lib/auth/session";
import { ActionError, createCompanyAction } from "@/lib/safe-action";
import {
  completeTaskSchema,
  createActivitySchema,
} from "@/modules/crm/schemas";

export const addActivity = createCompanyAction({
  schema: createActivitySchema,
  handler: async (input, { ctx, db, companyId }) => {
    // Permission depends on what the activity attaches to.
    const required = input.leadId ? "lead:update" : "contact:update";
    if (!hasPermission(ctx, required)) {
      throw new AuthorizationError(`Missing permission: ${required}`);
    }

    let contactId = input.contactId ?? null;
    if (input.leadId) {
      const lead = await db.lead.findUnique({
        where: { id: input.leadId },
        select: { id: true, contactId: true },
      });
      if (!lead) throw new ActionError("Lead not found.");
      contactId = lead.contactId;
    } else if (contactId) {
      const contact = await db.contact.findUnique({
        where: { id: contactId },
        select: { id: true },
      });
      if (!contact) throw new ActionError("Contact not found.");
    }

    const activity = await db.activity.create({
      data: {
        companyId,
        contactId,
        leadId: input.leadId ?? null,
        userId: ctx.user.id,
        type: input.type,
        content: input.content,
        dueAt: input.type === "TASK" ? input.dueAt : null,
      },
    });

    if (input.leadId) revalidatePath(`/leads/${input.leadId}`);
    if (contactId) revalidatePath(`/contacts/${contactId}`);
    return { id: activity.id };
  },
});

export const completeTask = createCompanyAction({
  schema: completeTaskSchema,
  handler: async (input, { ctx, db }) => {
    const task = await db.activity.findUnique({ where: { id: input.id } });
    if (!task || task.type !== "TASK") throw new ActionError("Task not found.");
    if (task.completedAt) return { id: task.id };

    const required = task.leadId ? "lead:update" : "contact:update";
    if (!hasPermission(ctx, required)) {
      throw new AuthorizationError(`Missing permission: ${required}`);
    }

    await db.activity.update({
      where: { id: task.id },
      data: { completedAt: new Date() },
    });
    if (task.leadId) revalidatePath(`/leads/${task.leadId}`);
    if (task.contactId) revalidatePath(`/contacts/${task.contactId}`);
    return { id: task.id };
  },
});
