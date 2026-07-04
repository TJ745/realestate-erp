"use server";

import { revalidatePath } from "next/cache";

import { writeAuditLog } from "@/lib/audit";
import { prisma } from "@/lib/db";
import { ActionError, createCompanyAction } from "@/lib/safe-action";
import type { TenantDb } from "@/lib/tenant";
import {
  addSalePaymentSchema,
  agreeSaleSchema,
  bounceSalePaymentSchema,
  cancelSaleSchema,
  completeSaleSchema,
  createSaleSchema,
  deleteSalePaymentSchema,
  recordSalePaymentSchema,
  saleIdSchema,
  updateSalePaymentSchema,
  updateSaleSchema,
} from "@/modules/sales/schemas";

function isUniqueViolation(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code: string }).code === "P2002"
  );
}

async function assertSaleRefs(
  db: TenantDb,
  companyId: string,
  input: {
    unitId: string;
    buyerId: string;
    leadId: string | null;
    agentId: string | null;
  },
) {
  const unit = await db.unit.findUnique({
    where: { id: input.unitId },
    select: { id: true },
  });
  if (!unit) throw new ActionError("Unit not found.");
  const buyer = await db.contact.findUnique({
    where: { id: input.buyerId },
    select: { id: true, status: true },
  });
  if (!buyer || buyer.status !== "ACTIVE") {
    throw new ActionError("Buyer contact not found or archived.");
  }
  if (input.leadId) {
    const lead = await db.lead.findUnique({
      where: { id: input.leadId },
      select: { id: true },
    });
    if (!lead) throw new ActionError("Source lead not found.");
  }
  if (input.agentId) {
    const membership = await prisma.membership.findFirst({
      where: { companyId, userId: input.agentId, status: "ACTIVE" },
      select: { id: true },
    });
    if (!membership) throw new ActionError("Agent is not an active member.");
  }
}

/** "S-2026-0001" — sequential per company/year; caller retries on P2002. */
async function nextSaleNumber(db: TenantDb): Promise<string> {
  const year = new Date().getFullYear();
  const count = await db.sale.count({
    where: { saleNumber: { startsWith: `S-${year}-` } },
  });
  return `S-${year}-${String(count + 1).padStart(4, "0")}`;
}

export const createSale = createCompanyAction({
  schema: createSaleSchema,
  permission: "sale:create",
  handler: async (input, { ctx, db, companyId }) => {
    await assertSaleRefs(db, companyId, input);

    let sale;
    for (let attempt = 0; ; attempt++) {
      const saleNumber = await nextSaleNumber(db);
      try {
        sale = await db.sale.create({
          data: { ...input, companyId, saleNumber, createdById: ctx.user.id },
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
      action: "sale.create",
      entityType: "Sale",
      entityId: sale.id,
      after: { saleNumber: sale.saleNumber, offer: input.offerPrice },
    });
    revalidatePath("/sales");
    return { id: sale.id };
  },
});

export const updateSale = createCompanyAction({
  schema: updateSaleSchema,
  permission: "sale:update",
  handler: async ({ id, ...data }, { ctx, db, companyId }) => {
    const sale = await db.sale.findUnique({ where: { id } });
    if (!sale) throw new ActionError("Sale not found.");
    if (sale.status !== "OFFER" && sale.status !== "NEGOTIATION") {
      throw new ActionError(
        "Only offers under negotiation can be edited.",
      );
    }
    await assertSaleRefs(db, companyId, data);
    await db.sale.update({ where: { id }, data });
    await writeAuditLog({
      companyId,
      actorId: ctx.user.id,
      action: "sale.update",
      entityType: "Sale",
      entityId: id,
      before: { offer: Number(sale.offerPrice) },
      after: { offer: data.offerPrice },
    });
    revalidatePath("/sales");
    revalidatePath(`/sales/${id}`);
    return { id };
  },
});

export const startNegotiation = createCompanyAction({
  schema: saleIdSchema,
  permission: "sale:update",
  handler: async ({ id }, { ctx, db, companyId }) => {
    const sale = await db.sale.findUnique({ where: { id } });
    if (!sale) throw new ActionError("Sale not found.");
    if (sale.status !== "OFFER") {
      throw new ActionError("Only open offers can move to negotiation.");
    }
    await db.sale.update({ where: { id }, data: { status: "NEGOTIATION" } });
    await writeAuditLog({
      companyId,
      actorId: ctx.user.id,
      action: "sale.negotiation",
      entityType: "Sale",
      entityId: id,
      after: { saleNumber: sale.saleNumber },
    });
    revalidatePath("/sales");
    revalidatePath(`/sales/${id}`);
    return { id };
  },
});

export const agreeSale = createCompanyAction({
  schema: agreeSaleSchema,
  permission: "sale:approve",
  handler: async (input, { ctx, db, companyId }) => {
    const sale = await db.sale.findUnique({ where: { id: input.id } });
    if (!sale) throw new ActionError("Sale not found.");
    if (sale.status !== "OFFER" && sale.status !== "NEGOTIATION") {
      throw new ActionError("Only offers or negotiations can be agreed.");
    }

    const conflicting = await db.sale.findFirst({
      where: {
        unitId: sale.unitId,
        status: "AGREED",
        id: { not: sale.id },
      },
      select: { saleNumber: true },
    });
    if (conflicting) {
      throw new ActionError(
        `Unit already has an agreed sale (${conflicting.saleNumber}). Cancel it first.`,
      );
    }

    const commissionAmount =
      input.commissionAmount ??
      (input.commissionRate !== null
        ? Math.round(input.agreedPrice * input.commissionRate) / 100
        : null);

    await db.sale.update({
      where: { id: sale.id },
      data: {
        status: "AGREED",
        agreedPrice: input.agreedPrice,
        agreementDate: input.agreementDate,
        commissionRate: input.commissionRate,
        commissionAmount,
      },
    });
    await db.unit.update({
      where: { id: sale.unitId },
      data: { status: "RESERVED" },
    });

    await writeAuditLog({
      companyId,
      actorId: ctx.user.id,
      action: "sale.agree",
      entityType: "Sale",
      entityId: sale.id,
      after: {
        saleNumber: sale.saleNumber,
        agreedPrice: input.agreedPrice,
        commission: commissionAmount,
      },
    });
    revalidatePath("/sales");
    revalidatePath(`/sales/${sale.id}`);
    return { id: sale.id };
  },
});

export const completeSale = createCompanyAction({
  schema: completeSaleSchema,
  permission: "sale:approve",
  handler: async (input, { ctx, db, companyId }) => {
    const sale = await db.sale.findUnique({ where: { id: input.id } });
    if (!sale) throw new ActionError("Sale not found.");
    if (sale.status !== "AGREED") {
      throw new ActionError("Only agreed sales can be completed.");
    }

    await db.sale.update({
      where: { id: sale.id },
      data: { status: "COMPLETED", completionDate: input.completionDate },
    });
    if (input.transferOwnership) {
      // Ownership passes to the buyer; the unit leaves active listings.
      await db.unit.update({
        where: { id: sale.unitId },
        data: {
          ownerId: sale.buyerId,
          status: "AVAILABLE",
          listingType: "NOT_LISTED",
        },
      });
    } else {
      await db.unit.update({
        where: { id: sale.unitId },
        data: { status: "AVAILABLE" },
      });
    }
    // Close out the source lead as won, if it isn't already.
    if (sale.leadId) {
      const lead = await db.lead.findUnique({
        where: { id: sale.leadId },
        select: { id: true, stage: true, contactId: true },
      });
      if (lead && lead.stage !== "WON") {
        await db.lead.update({
          where: { id: lead.id },
          data: { stage: "WON", stageChangedAt: new Date() },
        });
        await db.activity.create({
          data: {
            companyId,
            leadId: lead.id,
            contactId: lead.contactId,
            userId: ctx.user.id,
            type: "STAGE_CHANGE",
            content: `Stage: ${lead.stage} → WON (sale ${sale.saleNumber} completed)`,
          },
        });
      }
    }

    await writeAuditLog({
      companyId,
      actorId: ctx.user.id,
      action: "sale.complete",
      entityType: "Sale",
      entityId: sale.id,
      after: {
        saleNumber: sale.saleNumber,
        ownershipTransferred: input.transferOwnership,
      },
    });
    revalidatePath("/sales");
    revalidatePath(`/sales/${sale.id}`);
    return { id: sale.id };
  },
});

export const cancelSale = createCompanyAction({
  schema: cancelSaleSchema,
  permission: "sale:update",
  handler: async ({ id, reason }, { ctx, db, companyId }) => {
    const sale = await db.sale.findUnique({ where: { id } });
    if (!sale) throw new ActionError("Sale not found.");
    if (sale.status === "COMPLETED" || sale.status === "CANCELLED") {
      throw new ActionError("Completed or cancelled sales cannot change.");
    }

    const wasAgreed = sale.status === "AGREED";
    await db.sale.update({
      where: { id },
      data: {
        status: "CANCELLED",
        cancelledAt: new Date(),
        cancellationReason: reason,
      },
    });
    await db.salePayment.updateMany({
      where: { saleId: id, status: "PENDING" },
      data: { status: "CANCELLED" },
    });
    if (wasAgreed) {
      await db.unit.updateMany({
        where: { id: sale.unitId, status: "RESERVED" },
        data: { status: "AVAILABLE" },
      });
    }

    await writeAuditLog({
      companyId,
      actorId: ctx.user.id,
      action: "sale.cancel",
      entityType: "Sale",
      entityId: id,
      after: { saleNumber: sale.saleNumber, reason },
    });
    revalidatePath("/sales");
    revalidatePath(`/sales/${id}`);
    return { id };
  },
});

export const deleteSale = createCompanyAction({
  schema: saleIdSchema,
  permission: "sale:delete",
  handler: async ({ id }, { ctx, db, companyId }) => {
    const sale = await db.sale.findUnique({
      where: { id },
      include: { payments: { select: { status: true } } },
    });
    if (!sale) throw new ActionError("Sale not found.");
    if (sale.status !== "OFFER") {
      throw new ActionError("Only open offers can be deleted — cancel instead.");
    }
    if (sale.payments.some((p) => p.status === "PAID")) {
      throw new ActionError("Sales with recorded payments cannot be deleted.");
    }
    await db.sale.delete({ where: { id } });
    await writeAuditLog({
      companyId,
      actorId: ctx.user.id,
      action: "sale.delete",
      entityType: "Sale",
      entityId: id,
      before: { saleNumber: sale.saleNumber },
    });
    revalidatePath("/sales");
    return { id };
  },
});

// ---------------------------------------------------------------
// Payment plan
// ---------------------------------------------------------------

export const addSalePayment = createCompanyAction({
  schema: addSalePaymentSchema,
  permission: "sale:update",
  handler: async ({ saleId, ...data }, { ctx, db, companyId }) => {
    const sale = await db.sale.findUnique({ where: { id: saleId } });
    if (!sale) throw new ActionError("Sale not found.");
    if (sale.status === "CANCELLED") {
      throw new ActionError("Cancelled sales cannot take payments.");
    }
    const last = await db.salePayment.findFirst({
      where: { saleId },
      orderBy: { sequence: "desc" },
      select: { sequence: true },
    });
    const payment = await db.salePayment.create({
      data: {
        ...data,
        companyId,
        saleId,
        sequence: (last?.sequence ?? 0) + 1,
      },
    });
    await writeAuditLog({
      companyId,
      actorId: ctx.user.id,
      action: "sale_payment.create",
      entityType: "SalePayment",
      entityId: payment.id,
      after: { amount: data.amount, label: data.label },
    });
    revalidatePath(`/sales/${saleId}`);
    return { id: payment.id };
  },
});

export const updateSalePayment = createCompanyAction({
  schema: updateSalePaymentSchema,
  permission: "sale:update",
  handler: async ({ id, ...data }, { ctx, db, companyId }) => {
    const payment = await db.salePayment.findUnique({ where: { id } });
    if (!payment) throw new ActionError("Payment not found.");
    if (payment.status !== "PENDING") {
      throw new ActionError("Only pending payments can be edited.");
    }
    await db.salePayment.update({ where: { id }, data });
    await writeAuditLog({
      companyId,
      actorId: ctx.user.id,
      action: "sale_payment.update",
      entityType: "SalePayment",
      entityId: id,
      before: { amount: Number(payment.amount) },
      after: { amount: data.amount },
    });
    revalidatePath(`/sales/${payment.saleId}`);
    return { id };
  },
});

export const recordSalePayment = createCompanyAction({
  schema: recordSalePaymentSchema,
  permission: "sale:update",
  handler: async ({ id, reference }, { ctx, db, companyId }) => {
    const payment = await db.salePayment.findUnique({ where: { id } });
    if (!payment) throw new ActionError("Payment not found.");
    if (payment.status === "PAID") return { id };
    if (payment.status === "CANCELLED") {
      throw new ActionError("Cancelled payments cannot be paid.");
    }
    await db.salePayment.update({
      where: { id },
      data: { status: "PAID", paidAt: new Date(), reference },
    });
    await writeAuditLog({
      companyId,
      actorId: ctx.user.id,
      action: "sale_payment.paid",
      entityType: "SalePayment",
      entityId: id,
      after: { amount: Number(payment.amount), reference },
    });
    revalidatePath(`/sales/${payment.saleId}`);
    revalidatePath("/sales");
    return { id };
  },
});

export const bounceSalePayment = createCompanyAction({
  schema: bounceSalePaymentSchema,
  permission: "sale:update",
  handler: async ({ id, notes }, { ctx, db, companyId }) => {
    const payment = await db.salePayment.findUnique({ where: { id } });
    if (!payment) throw new ActionError("Payment not found.");
    if (payment.status === "CANCELLED") {
      throw new ActionError("Cancelled payments cannot bounce.");
    }
    await db.salePayment.update({
      where: { id },
      data: { status: "BOUNCED", paidAt: null, notes },
    });
    await writeAuditLog({
      companyId,
      actorId: ctx.user.id,
      action: "sale_payment.bounced",
      entityType: "SalePayment",
      entityId: id,
      after: { amount: Number(payment.amount), notes },
    });
    revalidatePath(`/sales/${payment.saleId}`);
    return { id };
  },
});

export const deleteSalePayment = createCompanyAction({
  schema: deleteSalePaymentSchema,
  permission: "sale:update",
  handler: async ({ id }, { ctx, db, companyId }) => {
    const payment = await db.salePayment.findUnique({ where: { id } });
    if (!payment) throw new ActionError("Payment not found.");
    if (payment.status === "PAID") {
      throw new ActionError("Paid payments cannot be deleted.");
    }
    await db.salePayment.delete({ where: { id } });
    await writeAuditLog({
      companyId,
      actorId: ctx.user.id,
      action: "sale_payment.delete",
      entityType: "SalePayment",
      entityId: id,
      before: { amount: Number(payment.amount) },
    });
    revalidatePath(`/sales/${payment.saleId}`);
    return { id };
  },
});
