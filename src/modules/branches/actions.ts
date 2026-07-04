"use server";

import { revalidatePath } from "next/cache";

import { writeAuditLog } from "@/lib/audit";
import { ActionError, createCompanyAction } from "@/lib/safe-action";
import {
  createBranchSchema,
  deleteBranchSchema,
  updateBranchSchema,
} from "@/modules/branches/schemas";

function isUniqueViolation(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code: string }).code === "P2002"
  );
}

export const createBranch = createCompanyAction({
  schema: createBranchSchema,
  permission: "branch:create",
  handler: async (input, { ctx, db, companyId }) => {
    let branch;
    try {
      // companyId is also injected by tenantDb; stated here for the types.
      branch = await db.branch.create({ data: { ...input, companyId } });
    } catch (error) {
      if (isUniqueViolation(error)) {
        throw new ActionError(`Branch code "${input.code}" is already in use.`);
      }
      throw error;
    }
    await writeAuditLog({
      companyId,
      actorId: ctx.user.id,
      action: "branch.create",
      entityType: "Branch",
      entityId: branch.id,
      after: { name: branch.name, code: branch.code },
    });
    revalidatePath("/settings/branches");
    return { id: branch.id };
  },
});

export const updateBranch = createCompanyAction({
  schema: updateBranchSchema,
  permission: "branch:update",
  handler: async ({ id, ...data }, { ctx, db, companyId }) => {
    const before = await db.branch.findUnique({ where: { id } });
    if (!before) throw new ActionError("Branch not found.");
    if (before.isHeadquarters && data.status === "INACTIVE") {
      throw new ActionError("The headquarters branch cannot be deactivated.");
    }
    let branch;
    try {
      branch = await db.branch.update({ where: { id }, data });
    } catch (error) {
      if (isUniqueViolation(error)) {
        throw new ActionError(`Branch code "${data.code}" is already in use.`);
      }
      throw error;
    }
    await writeAuditLog({
      companyId,
      actorId: ctx.user.id,
      action: "branch.update",
      entityType: "Branch",
      entityId: branch.id,
      before: { name: before.name, code: before.code, status: before.status },
      after: { name: branch.name, code: branch.code, status: branch.status },
    });
    revalidatePath("/settings/branches");
    return { id: branch.id };
  },
});

export const deleteBranch = createCompanyAction({
  schema: deleteBranchSchema,
  permission: "branch:delete",
  handler: async ({ id }, { ctx, db, companyId }) => {
    const branch = await db.branch.findUnique({
      where: { id },
      include: { _count: { select: { memberships: true } } },
    });
    if (!branch) throw new ActionError("Branch not found.");
    if (branch.isHeadquarters) {
      throw new ActionError("The headquarters branch cannot be deleted.");
    }
    if (branch._count.memberships > 0) {
      throw new ActionError(
        `Reassign ${branch._count.memberships} member(s) before deleting this branch.`,
      );
    }
    await db.branch.delete({ where: { id } });
    await writeAuditLog({
      companyId,
      actorId: ctx.user.id,
      action: "branch.delete",
      entityType: "Branch",
      entityId: id,
      before: { name: branch.name, code: branch.code },
    });
    revalidatePath("/settings/branches");
    return { id };
  },
});
