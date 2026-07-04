"use server";

import { revalidatePath } from "next/cache";
import { UTApi } from "uploadthing/server";

import { writeAuditLog } from "@/lib/audit";
import { env } from "@/lib/env";
import { ActionError, createCompanyAction } from "@/lib/safe-action";
import type { TenantDb } from "@/lib/tenant";
import {
  createDocumentSchema,
  deleteDocumentSchema,
  updateDocumentSchema,
  type DocumentLinkTypeValue,
} from "@/modules/documents/schemas";

/**
 * Validates the linked record belongs to this tenant and returns its
 * display label (denormalized onto the document).
 */
async function resolveLink(
  db: TenantDb,
  linkedType: DocumentLinkTypeValue,
  linkedId: string | null,
): Promise<string | null> {
  if (linkedType === "NONE" || !linkedId) return null;
  switch (linkedType) {
    case "CONTACT": {
      const record = await db.contact.findUnique({
        where: { id: linkedId },
        select: { firstName: true, lastName: true },
      });
      if (!record) throw new ActionError("Linked contact not found.");
      return `${record.firstName} ${record.lastName}`;
    }
    case "BUILDING": {
      const record = await db.building.findUnique({
        where: { id: linkedId },
        select: { name: true },
      });
      if (!record) throw new ActionError("Linked building not found.");
      return record.name;
    }
    case "UNIT": {
      const record = await db.unit.findUnique({
        where: { id: linkedId },
        select: { unitNumber: true, building: { select: { name: true } } },
      });
      if (!record) throw new ActionError("Linked unit not found.");
      return `${record.building.name} · ${record.unitNumber}`;
    }
    case "LEASE": {
      const record = await db.lease.findUnique({
        where: { id: linkedId },
        select: { leaseNumber: true },
      });
      if (!record) throw new ActionError("Linked lease not found.");
      return record.leaseNumber;
    }
    case "SALE": {
      const record = await db.sale.findUnique({
        where: { id: linkedId },
        select: { saleNumber: true },
      });
      if (!record) throw new ActionError("Linked sale not found.");
      return record.saleNumber;
    }
    case "TICKET": {
      const record = await db.maintenanceTicket.findUnique({
        where: { id: linkedId },
        select: { ticketNumber: true },
      });
      if (!record) throw new ActionError("Linked ticket not found.");
      return record.ticketNumber;
    }
    case "EMPLOYEE": {
      const record = await db.employee.findUnique({
        where: { id: linkedId },
        select: { firstName: true, lastName: true },
      });
      if (!record) throw new ActionError("Linked employee not found.");
      return `${record.firstName} ${record.lastName}`;
    }
  }
}

export const createDocument = createCompanyAction({
  schema: createDocumentSchema,
  permission: "document:upload",
  handler: async (input, { ctx, db, companyId }) => {
    const linkedLabel = await resolveLink(db, input.linkedType, input.linkedId);
    const document = await db.document.create({
      data: {
        ...input,
        linkedLabel,
        companyId,
        uploadedById: ctx.user.id,
      },
    });
    await writeAuditLog({
      companyId,
      actorId: ctx.user.id,
      action: "document.create",
      entityType: "Document",
      entityId: document.id,
      after: { name: document.name, category: document.category },
    });
    revalidatePath("/documents");
    return { id: document.id };
  },
});

export const updateDocument = createCompanyAction({
  schema: updateDocumentSchema,
  permission: "document:update",
  handler: async ({ id, ...data }, { ctx, db, companyId }) => {
    const before = await db.document.findUnique({ where: { id } });
    if (!before) throw new ActionError("Document not found.");
    const linkedLabel = await resolveLink(db, data.linkedType, data.linkedId);
    await db.document.update({ where: { id }, data: { ...data, linkedLabel } });
    await writeAuditLog({
      companyId,
      actorId: ctx.user.id,
      action: "document.update",
      entityType: "Document",
      entityId: id,
      before: { name: before.name, category: before.category },
      after: { name: data.name, category: data.category },
    });
    revalidatePath("/documents");
    return { id };
  },
});

export const deleteDocument = createCompanyAction({
  schema: deleteDocumentSchema,
  permission: "document:delete",
  handler: async ({ id }, { ctx, db, companyId }) => {
    const document = await db.document.findUnique({ where: { id } });
    if (!document) throw new ActionError("Document not found.");

    await db.document.delete({ where: { id } });
    // Best-effort removal from storage — the DB row is the source of truth.
    if (env.UPLOADTHING_TOKEN) {
      try {
        await new UTApi().deleteFiles(document.fileKey);
      } catch (error) {
        console.error("[documents] storage delete failed", {
          fileKey: document.fileKey,
          error,
        });
      }
    }

    await writeAuditLog({
      companyId,
      actorId: ctx.user.id,
      action: "document.delete",
      entityType: "Document",
      entityId: id,
      before: { name: document.name, fileKey: document.fileKey },
    });
    revalidatePath("/documents");
    return { id };
  },
});
