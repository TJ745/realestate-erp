"use server";

import { revalidatePath } from "next/cache";

import { writeAuditLog } from "@/lib/audit";
import { ActionError, createCompanyAction } from "@/lib/safe-action";
import type { TenantDb } from "@/lib/tenant";
import {
  createExpenseSchema,
  expenseIdSchema,
  payExpenseSchema,
  rejectExpenseSchema,
  updateExpenseSchema,
} from "@/modules/accounting/schemas";

async function assertExpenseRefs(
  db: TenantDb,
  input: { vendorId: string | null; buildingId: string | null },
) {
  if (input.vendorId) {
    const vendor = await db.vendor.findUnique({
      where: { id: input.vendorId },
      select: { id: true },
    });
    if (!vendor) throw new ActionError("Vendor not found.");
  }
  if (input.buildingId) {
    const building = await db.building.findUnique({
      where: { id: input.buildingId },
      select: { id: true },
    });
    if (!building) throw new ActionError("Building not found.");
  }
}

export const createExpense = createCompanyAction({
  schema: createExpenseSchema,
  permission: "accounting:create",
  handler: async (input, { ctx, db, companyId }) => {
    await assertExpenseRefs(db, input);
    const expense = await db.expense.create({
      data: { ...input, companyId, createdById: ctx.user.id },
    });
    await writeAuditLog({
      companyId,
      actorId: ctx.user.id,
      action: "expense.create",
      entityType: "Expense",
      entityId: expense.id,
      after: { description: input.description, amount: input.amount },
    });
    revalidatePath("/accounting/expenses");
    return { id: expense.id };
  },
});

export const updateExpense = createCompanyAction({
  schema: updateExpenseSchema,
  permission: "accounting:update",
  handler: async ({ id, ...data }, { ctx, db, companyId }) => {
    const expense = await db.expense.findUnique({ where: { id } });
    if (!expense) throw new ActionError("Expense not found.");
    if (expense.status !== "PENDING") {
      throw new ActionError("Only pending expenses can be edited.");
    }
    await assertExpenseRefs(db, data);
    await db.expense.update({ where: { id }, data });
    await writeAuditLog({
      companyId,
      actorId: ctx.user.id,
      action: "expense.update",
      entityType: "Expense",
      entityId: id,
      before: { amount: Number(expense.amount) },
      after: { amount: data.amount },
    });
    revalidatePath("/accounting/expenses");
    return { id };
  },
});

export const approveExpense = createCompanyAction({
  schema: expenseIdSchema,
  permission: "accounting:approve",
  handler: async ({ id }, { ctx, db, companyId }) => {
    const expense = await db.expense.findUnique({ where: { id } });
    if (!expense) throw new ActionError("Expense not found.");
    if (expense.status !== "PENDING") {
      throw new ActionError("Only pending expenses can be approved.");
    }
    await db.expense.update({
      where: { id },
      data: { status: "APPROVED", approvedById: ctx.user.id },
    });
    await writeAuditLog({
      companyId,
      actorId: ctx.user.id,
      action: "expense.approve",
      entityType: "Expense",
      entityId: id,
      after: { amount: Number(expense.amount) },
    });
    revalidatePath("/accounting/expenses");
    return { id };
  },
});

export const rejectExpense = createCompanyAction({
  schema: rejectExpenseSchema,
  permission: "accounting:approve",
  handler: async ({ id, reason }, { ctx, db, companyId }) => {
    const expense = await db.expense.findUnique({ where: { id } });
    if (!expense) throw new ActionError("Expense not found.");
    if (expense.status !== "PENDING") {
      throw new ActionError("Only pending expenses can be rejected.");
    }
    await db.expense.update({
      where: { id },
      data: { status: "REJECTED", notes: reason ?? expense.notes },
    });
    await writeAuditLog({
      companyId,
      actorId: ctx.user.id,
      action: "expense.reject",
      entityType: "Expense",
      entityId: id,
      after: { reason },
    });
    revalidatePath("/accounting/expenses");
    return { id };
  },
});

export const payExpense = createCompanyAction({
  schema: payExpenseSchema,
  permission: "accounting:update",
  handler: async ({ id, method, reference }, { ctx, db, companyId }) => {
    const expense = await db.expense.findUnique({ where: { id } });
    if (!expense) throw new ActionError("Expense not found.");
    if (expense.status !== "APPROVED") {
      throw new ActionError("Only approved expenses can be paid.");
    }
    await db.expense.update({
      where: { id },
      data: { status: "PAID", paidAt: new Date(), method, reference },
    });
    await writeAuditLog({
      companyId,
      actorId: ctx.user.id,
      action: "expense.pay",
      entityType: "Expense",
      entityId: id,
      after: { amount: Number(expense.amount), method, reference },
    });
    revalidatePath("/accounting/expenses");
    revalidatePath("/accounting");
    return { id };
  },
});

export const deleteExpense = createCompanyAction({
  schema: expenseIdSchema,
  permission: "accounting:delete",
  handler: async ({ id }, { ctx, db, companyId }) => {
    const expense = await db.expense.findUnique({ where: { id } });
    if (!expense) throw new ActionError("Expense not found.");
    if (expense.status === "PAID") {
      throw new ActionError("Paid expenses cannot be deleted.");
    }
    await db.expense.delete({ where: { id } });
    await writeAuditLog({
      companyId,
      actorId: ctx.user.id,
      action: "expense.delete",
      entityType: "Expense",
      entityId: id,
      before: {
        description: expense.description,
        amount: Number(expense.amount),
      },
    });
    revalidatePath("/accounting/expenses");
    return { id };
  },
});
