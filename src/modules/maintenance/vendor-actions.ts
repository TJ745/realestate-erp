"use server";

import { revalidatePath } from "next/cache";

import { writeAuditLog } from "@/lib/audit";
import { ActionError, createCompanyAction } from "@/lib/safe-action";
import {
  createVendorSchema,
  deleteVendorSchema,
  updateVendorSchema,
} from "@/modules/maintenance/schemas";

function isUniqueViolation(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code: string }).code === "P2002"
  );
}

export const createVendor = createCompanyAction({
  schema: createVendorSchema,
  permission: "vendor:create",
  handler: async (input, { ctx, db, companyId }) => {
    let vendor;
    try {
      vendor = await db.vendor.create({ data: { ...input, companyId } });
    } catch (error) {
      if (isUniqueViolation(error)) {
        throw new ActionError(`A vendor named "${input.name}" already exists.`);
      }
      throw error;
    }
    await writeAuditLog({
      companyId,
      actorId: ctx.user.id,
      action: "vendor.create",
      entityType: "Vendor",
      entityId: vendor.id,
      after: { name: vendor.name, category: vendor.category },
    });
    revalidatePath("/vendors");
    return { id: vendor.id };
  },
});

export const updateVendor = createCompanyAction({
  schema: updateVendorSchema,
  permission: "vendor:update",
  handler: async ({ id, ...data }, { ctx, db, companyId }) => {
    const before = await db.vendor.findUnique({ where: { id } });
    if (!before) throw new ActionError("Vendor not found.");
    let vendor;
    try {
      vendor = await db.vendor.update({ where: { id }, data });
    } catch (error) {
      if (isUniqueViolation(error)) {
        throw new ActionError(`A vendor named "${data.name}" already exists.`);
      }
      throw error;
    }
    await writeAuditLog({
      companyId,
      actorId: ctx.user.id,
      action: "vendor.update",
      entityType: "Vendor",
      entityId: id,
      before: { name: before.name, status: before.status },
      after: { name: vendor.name, status: vendor.status },
    });
    revalidatePath("/vendors");
    return { id };
  },
});

export const deleteVendor = createCompanyAction({
  schema: deleteVendorSchema,
  permission: "vendor:delete",
  handler: async ({ id }, { ctx, db, companyId }) => {
    const vendor = await db.vendor.findUnique({
      where: { id },
      include: { _count: { select: { tickets: true } } },
    });
    if (!vendor) throw new ActionError("Vendor not found.");
    if (vendor._count.tickets > 0) {
      throw new ActionError(
        "Vendors with job history cannot be deleted — set them inactive instead.",
      );
    }
    await db.vendor.delete({ where: { id } });
    await writeAuditLog({
      companyId,
      actorId: ctx.user.id,
      action: "vendor.delete",
      entityType: "Vendor",
      entityId: id,
      before: { name: vendor.name },
    });
    revalidatePath("/vendors");
    return { id };
  },
});
