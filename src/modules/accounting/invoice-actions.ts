"use server";

import { revalidatePath } from "next/cache";

import { writeAuditLog } from "@/lib/audit";
import { ActionError, createCompanyAction } from "@/lib/safe-action";
import type { TenantDb } from "@/lib/tenant";
import {
  createInvoiceSchema,
  invoiceIdSchema,
  payInvoiceSchema,
  updateInvoiceSchema,
  type LineItem,
} from "@/modules/accounting/schemas";

function isUniqueViolation(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code: string }).code === "P2002"
  );
}

/** "INV-2026-0001" — sequential per company/year; caller retries on P2002. */
async function nextInvoiceNumber(db: TenantDb): Promise<string> {
  const year = new Date().getFullYear();
  const count = await db.invoice.count({
    where: { invoiceNumber: { startsWith: `INV-${year}-` } },
  });
  return `INV-${year}-${String(count + 1).padStart(4, "0")}`;
}

function computeTotals(lineItems: LineItem[], taxRate: number | null) {
  const subtotal =
    Math.round(
      lineItems.reduce((sum, item) => sum + item.quantity * item.unitPrice, 0) *
        100,
    ) / 100;
  const taxAmount =
    taxRate !== null ? Math.round(subtotal * taxRate) / 100 : null;
  const total = Math.round((subtotal + (taxAmount ?? 0)) * 100) / 100;
  return { subtotal, taxAmount, total };
}

async function assertBillTo(db: TenantDb, contactId: string) {
  const contact = await db.contact.findUnique({
    where: { id: contactId },
    select: { id: true, status: true },
  });
  if (!contact || contact.status !== "ACTIVE") {
    throw new ActionError("Billed contact not found or archived.");
  }
}

export const createInvoice = createCompanyAction({
  schema: createInvoiceSchema,
  permission: "accounting:create",
  handler: async (input, { ctx, db, companyId }) => {
    await assertBillTo(db, input.contactId);
    if (input.dueDate < input.issueDate) {
      throw new ActionError("Due date must be on or after the issue date.");
    }
    const totals = computeTotals(input.lineItems, input.taxRate);

    let invoice;
    for (let attempt = 0; ; attempt++) {
      const invoiceNumber = await nextInvoiceNumber(db);
      try {
        invoice = await db.invoice.create({
          data: {
            ...input,
            ...totals,
            companyId,
            invoiceNumber,
            createdById: ctx.user.id,
          },
        });
        break;
      } catch (error) {
        if (isUniqueViolation(error) && attempt < 3) continue;
        throw error;
      }
    }

    await writeAuditLog({
      companyId,
      actorId: ctx.user.id,
      action: "invoice.create",
      entityType: "Invoice",
      entityId: invoice.id,
      after: { invoiceNumber: invoice.invoiceNumber, total: totals.total },
    });
    revalidatePath("/accounting/invoices");
    return { id: invoice.id };
  },
});

export const updateInvoice = createCompanyAction({
  schema: updateInvoiceSchema,
  permission: "accounting:update",
  handler: async ({ id, ...data }, { ctx, db, companyId }) => {
    const invoice = await db.invoice.findUnique({ where: { id } });
    if (!invoice) throw new ActionError("Invoice not found.");
    if (invoice.status !== "DRAFT") {
      throw new ActionError("Only draft invoices can be edited.");
    }
    await assertBillTo(db, data.contactId);
    if (data.dueDate < data.issueDate) {
      throw new ActionError("Due date must be on or after the issue date.");
    }
    const totals = computeTotals(data.lineItems, data.taxRate);
    await db.invoice.update({ where: { id }, data: { ...data, ...totals } });
    await writeAuditLog({
      companyId,
      actorId: ctx.user.id,
      action: "invoice.update",
      entityType: "Invoice",
      entityId: id,
      before: { total: Number(invoice.total) },
      after: { total: totals.total },
    });
    revalidatePath("/accounting/invoices");
    return { id };
  },
});

export const sendInvoice = createCompanyAction({
  schema: invoiceIdSchema,
  permission: "accounting:update",
  handler: async ({ id }, { ctx, db, companyId }) => {
    const invoice = await db.invoice.findUnique({ where: { id } });
    if (!invoice) throw new ActionError("Invoice not found.");
    if (invoice.status !== "DRAFT") {
      throw new ActionError("Only draft invoices can be sent.");
    }
    await db.invoice.update({
      where: { id },
      data: { status: "SENT", sentAt: new Date() },
    });
    await writeAuditLog({
      companyId,
      actorId: ctx.user.id,
      action: "invoice.send",
      entityType: "Invoice",
      entityId: id,
      after: { invoiceNumber: invoice.invoiceNumber },
    });
    revalidatePath("/accounting/invoices");
    return { id };
  },
});

export const payInvoice = createCompanyAction({
  schema: payInvoiceSchema,
  permission: "accounting:update",
  handler: async ({ id, method, reference }, { ctx, db, companyId }) => {
    const invoice = await db.invoice.findUnique({ where: { id } });
    if (!invoice) throw new ActionError("Invoice not found.");
    if (invoice.status !== "DRAFT" && invoice.status !== "SENT") {
      throw new ActionError("This invoice can no longer be paid.");
    }
    await db.invoice.update({
      where: { id },
      data: {
        status: "PAID",
        paidAt: new Date(),
        paymentMethod: method,
        paymentReference: reference,
      },
    });
    await writeAuditLog({
      companyId,
      actorId: ctx.user.id,
      action: "invoice.pay",
      entityType: "Invoice",
      entityId: id,
      after: {
        invoiceNumber: invoice.invoiceNumber,
        total: Number(invoice.total),
        method,
        reference,
      },
    });
    revalidatePath("/accounting/invoices");
    revalidatePath("/accounting");
    return { id };
  },
});

export const cancelInvoice = createCompanyAction({
  schema: invoiceIdSchema,
  permission: "accounting:update",
  handler: async ({ id }, { ctx, db, companyId }) => {
    const invoice = await db.invoice.findUnique({ where: { id } });
    if (!invoice) throw new ActionError("Invoice not found.");
    if (invoice.status === "PAID" || invoice.status === "CANCELLED") {
      throw new ActionError("Paid or cancelled invoices cannot change.");
    }
    await db.invoice.update({ where: { id }, data: { status: "CANCELLED" } });
    await writeAuditLog({
      companyId,
      actorId: ctx.user.id,
      action: "invoice.cancel",
      entityType: "Invoice",
      entityId: id,
      after: { invoiceNumber: invoice.invoiceNumber },
    });
    revalidatePath("/accounting/invoices");
    return { id };
  },
});

export const deleteInvoice = createCompanyAction({
  schema: invoiceIdSchema,
  permission: "accounting:delete",
  handler: async ({ id }, { ctx, db, companyId }) => {
    const invoice = await db.invoice.findUnique({ where: { id } });
    if (!invoice) throw new ActionError("Invoice not found.");
    if (invoice.status !== "DRAFT") {
      throw new ActionError("Only draft invoices can be deleted.");
    }
    await db.invoice.delete({ where: { id } });
    await writeAuditLog({
      companyId,
      actorId: ctx.user.id,
      action: "invoice.delete",
      entityType: "Invoice",
      entityId: id,
      before: { invoiceNumber: invoice.invoiceNumber },
    });
    revalidatePath("/accounting/invoices");
    return { id };
  },
});
