"use server";

import { revalidatePath } from "next/cache";

import { writeAuditLog } from "@/lib/audit";
import { ActionError, createCompanyAction } from "@/lib/safe-action";
import {
  createRoleSchema,
  deleteRoleSchema,
  updateRoleSchema,
} from "@/modules/roles/schemas";

/** Fully locked: editing it could brick a company's admin access. */
const LOCKED_ROLE_NAME = "Company Owner";

function isUniqueViolation(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code: string }).code === "P2002"
  );
}

export const createRole = createCompanyAction({
  schema: createRoleSchema,
  permission: "role:create",
  handler: async (input, { ctx, db, companyId }) => {
    let role;
    try {
      // companyId is also injected by tenantDb; stated here for the types.
      role = await db.role.create({
        data: {
          companyId,
          name: input.name,
          description: input.description,
          permissions: input.permissions,
          isSystem: false,
        },
      });
    } catch (error) {
      if (isUniqueViolation(error)) {
        throw new ActionError(`A role named "${input.name}" already exists.`);
      }
      throw error;
    }
    await writeAuditLog({
      companyId,
      actorId: ctx.user.id,
      action: "role.create",
      entityType: "Role",
      entityId: role.id,
      after: { name: role.name, permissions: role.permissions.length },
    });
    revalidatePath("/settings/roles");
    return { id: role.id };
  },
});

export const updateRole = createCompanyAction({
  schema: updateRoleSchema,
  permission: "role:update",
  handler: async (input, { ctx, db, companyId }) => {
    const role = await db.role.findUnique({ where: { id: input.id } });
    if (!role) throw new ActionError("Role not found.");
    if (role.isSystem && role.name === LOCKED_ROLE_NAME) {
      throw new ActionError("The Company Owner role cannot be modified.");
    }
    // System roles keep their identity; only their permissions are tunable.
    const name = role.isSystem ? role.name : input.name;
    const description = role.isSystem ? role.description : input.description;

    let updated;
    try {
      updated = await db.role.update({
        where: { id: role.id },
        data: { name, description, permissions: input.permissions },
      });
    } catch (error) {
      if (isUniqueViolation(error)) {
        throw new ActionError(`A role named "${input.name}" already exists.`);
      }
      throw error;
    }
    await writeAuditLog({
      companyId,
      actorId: ctx.user.id,
      action: "role.update",
      entityType: "Role",
      entityId: role.id,
      before: { name: role.name, permissions: role.permissions },
      after: { name: updated.name, permissions: updated.permissions },
    });
    revalidatePath("/settings/roles");
    revalidatePath(`/settings/roles/${role.id}`);
    return { id: role.id };
  },
});

export const deleteRole = createCompanyAction({
  schema: deleteRoleSchema,
  permission: "role:delete",
  handler: async (input, { ctx, db, companyId }) => {
    const role = await db.role.findUnique({
      where: { id: input.id },
      include: {
        _count: { select: { memberships: true, invitations: true } },
      },
    });
    if (!role) throw new ActionError("Role not found.");
    if (role.isSystem) {
      throw new ActionError("System roles cannot be deleted.");
    }
    if (role._count.memberships > 0) {
      throw new ActionError(
        `Reassign ${role._count.memberships} member(s) before deleting this role.`,
      );
    }
    if (role._count.invitations > 0) {
      throw new ActionError(
        "Revoke pending invitations using this role before deleting it.",
      );
    }
    await db.role.delete({ where: { id: role.id } });
    await writeAuditLog({
      companyId,
      actorId: ctx.user.id,
      action: "role.delete",
      entityType: "Role",
      entityId: role.id,
      before: { name: role.name },
    });
    revalidatePath("/settings/roles");
    return { id: role.id };
  },
});
