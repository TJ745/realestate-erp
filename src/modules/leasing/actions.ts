"use server";

import { revalidatePath } from "next/cache";

import { writeAuditLog } from "@/lib/audit";
import { ActionError, createCompanyAction } from "@/lib/safe-action";
import type { TenantDb } from "@/lib/tenant";
import { onRentReceived } from "@/modules/automation/engine";
import { generateSchedule } from "@/modules/leasing/schedule";
import {
  bouncePaymentSchema,
  createLeaseSchema,
  leaseIdSchema,
  recordPaymentSchema,
  renewLeaseSchema,
  terminateLeaseSchema,
  updateLeaseSchema,
  updatePaymentSchema,
} from "@/modules/leasing/schemas";

function isUniqueViolation(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code: string }).code === "P2002"
  );
}

async function assertLeaseRefs(
  db: TenantDb,
  unitId: string,
  tenantId: string,
) {
  const unit = await db.unit.findUnique({
    where: { id: unitId },
    select: { id: true },
  });
  if (!unit) throw new ActionError("Unit not found.");
  const tenant = await db.contact.findUnique({
    where: { id: tenantId },
    select: { id: true, status: true },
  });
  if (!tenant || tenant.status !== "ACTIVE") {
    throw new ActionError("Tenant contact not found or archived.");
  }
}

/** "L-2026-0001" — sequential per company/year; caller retries on P2002. */
async function nextLeaseNumber(db: TenantDb): Promise<string> {
  const year = new Date().getFullYear();
  const count = await db.lease.count({
    where: { leaseNumber: { startsWith: `L-${year}-` } },
  });
  return `L-${year}-${String(count + 1).padStart(4, "0")}`;
}

export const createLease = createCompanyAction({
  schema: createLeaseSchema,
  permission: "lease:create",
  handler: async (input, { ctx, db, companyId }) => {
    await assertLeaseRefs(db, input.unitId, input.tenantId);

    const schedule = generateSchedule(
      input.startDate,
      input.endDate,
      input.rentAmount,
      input.paymentFrequency,
    );

    let lease;
    for (let attempt = 0; ; attempt++) {
      const leaseNumber = await nextLeaseNumber(db);
      try {
        lease = await db.lease.create({
          data: {
            ...input,
            companyId,
            leaseNumber,
            createdById: ctx.user.id,
          },
        });
        break;
      } catch (error) {
        // Concurrent creates can collide on the sequence — retry once or twice.
        if (isUniqueViolation(error) && attempt < 3) continue;
        throw error;
      }
    }

    await db.rentPayment.createMany({
      data: schedule.map((installment) => ({
        companyId,
        leaseId: lease.id,
        sequence: installment.sequence,
        dueDate: installment.dueDate,
        amount: installment.amount,
      })),
    });

    await writeAuditLog({
      companyId,
      actorId: ctx.user.id,
      action: "lease.create",
      entityType: "Lease",
      entityId: lease.id,
      after: {
        leaseNumber: lease.leaseNumber,
        rent: input.rentAmount,
        installments: schedule.length,
      },
    });
    revalidatePath("/leases");
    return { id: lease.id };
  },
});

export const updateLease = createCompanyAction({
  schema: updateLeaseSchema,
  permission: "lease:update",
  handler: async ({ id, ...data }, { ctx, db, companyId }) => {
    const lease = await db.lease.findUnique({ where: { id } });
    if (!lease) throw new ActionError("Lease not found.");
    if (lease.status !== "DRAFT") {
      throw new ActionError(
        "Only draft leases can be edited. Terminate or renew instead.",
      );
    }
    await assertLeaseRefs(db, data.unitId, data.tenantId);

    // Draft terms changed → regenerate the untouched schedule.
    const schedule = generateSchedule(
      data.startDate,
      data.endDate,
      data.rentAmount,
      data.paymentFrequency,
    );
    await db.rentPayment.deleteMany({ where: { leaseId: id } });
    await db.lease.update({ where: { id }, data });
    await db.rentPayment.createMany({
      data: schedule.map((installment) => ({
        companyId,
        leaseId: id,
        sequence: installment.sequence,
        dueDate: installment.dueDate,
        amount: installment.amount,
      })),
    });

    await writeAuditLog({
      companyId,
      actorId: ctx.user.id,
      action: "lease.update",
      entityType: "Lease",
      entityId: id,
      before: { rent: Number(lease.rentAmount) },
      after: { rent: data.rentAmount, installments: schedule.length },
    });
    revalidatePath("/leases");
    revalidatePath(`/leases/${id}`);
    return { id };
  },
});

export const activateLease = createCompanyAction({
  schema: leaseIdSchema,
  permission: "lease:update",
  handler: async ({ id }, { ctx, db, companyId }) => {
    const lease = await db.lease.findUnique({ where: { id } });
    if (!lease) throw new ActionError("Lease not found.");
    if (lease.status !== "DRAFT") {
      throw new ActionError("Only draft leases can be activated.");
    }

    const conflicting = await db.lease.findFirst({
      where: {
        unitId: lease.unitId,
        status: "ACTIVE",
        id: { not: lease.id },
      },
      select: { leaseNumber: true },
    });
    if (conflicting) {
      throw new ActionError(
        `Unit already has an active lease (${conflicting.leaseNumber}). Terminate or renew it first.`,
      );
    }

    await db.lease.update({ where: { id }, data: { status: "ACTIVE" } });
    await db.unit.update({
      where: { id: lease.unitId },
      data: { status: "OCCUPIED" },
    });
    // Activating a renewal closes out the lease it replaces.
    if (lease.renewedFromId) {
      await db.lease.updateMany({
        where: { id: lease.renewedFromId, status: "ACTIVE" },
        data: { status: "RENEWED" },
      });
      await db.rentPayment.updateMany({
        where: { leaseId: lease.renewedFromId, status: "PENDING" },
        data: { status: "CANCELLED" },
      });
    }

    await writeAuditLog({
      companyId,
      actorId: ctx.user.id,
      action: "lease.activate",
      entityType: "Lease",
      entityId: id,
      after: { leaseNumber: lease.leaseNumber },
    });
    revalidatePath("/leases");
    revalidatePath(`/leases/${id}`);
    return { id };
  },
});

export const terminateLease = createCompanyAction({
  schema: terminateLeaseSchema,
  permission: "lease:terminate",
  handler: async ({ id, reason }, { ctx, db, companyId }) => {
    const lease = await db.lease.findUnique({ where: { id } });
    if (!lease) throw new ActionError("Lease not found.");
    if (lease.status !== "ACTIVE") {
      throw new ActionError("Only active leases can be terminated.");
    }

    await db.lease.update({
      where: { id },
      data: {
        status: "TERMINATED",
        terminatedAt: new Date(),
        terminationReason: reason,
      },
    });
    await db.rentPayment.updateMany({
      where: { leaseId: id, status: "PENDING" },
      data: { status: "CANCELLED" },
    });
    await db.unit.update({
      where: { id: lease.unitId },
      data: { status: "AVAILABLE" },
    });

    await writeAuditLog({
      companyId,
      actorId: ctx.user.id,
      action: "lease.terminate",
      entityType: "Lease",
      entityId: id,
      after: { leaseNumber: lease.leaseNumber, reason },
    });
    revalidatePath("/leases");
    revalidatePath(`/leases/${id}`);
    return { id };
  },
});

export const renewLease = createCompanyAction({
  schema: renewLeaseSchema,
  permission: "lease:renew",
  handler: async (input, { ctx, db, companyId }) => {
    const source = await db.lease.findUnique({
      where: { id: input.id },
      include: { renewedTo: { select: { id: true, leaseNumber: true } } },
    });
    if (!source) throw new ActionError("Lease not found.");
    if (source.status !== "ACTIVE") {
      throw new ActionError("Only active leases can be renewed.");
    }
    if (source.renewedTo) {
      throw new ActionError(
        `A renewal already exists (${source.renewedTo.leaseNumber}).`,
      );
    }

    const schedule = generateSchedule(
      input.startDate,
      input.endDate,
      input.rentAmount,
      input.paymentFrequency,
    );

    let renewal;
    for (let attempt = 0; ; attempt++) {
      const leaseNumber = await nextLeaseNumber(db);
      try {
        renewal = await db.lease.create({
          data: {
            companyId,
            leaseNumber,
            unitId: source.unitId,
            tenantId: source.tenantId,
            branchId: source.branchId,
            startDate: input.startDate,
            endDate: input.endDate,
            rentAmount: input.rentAmount,
            paymentFrequency: input.paymentFrequency,
            securityDeposit: source.securityDeposit,
            noticePeriodDays: source.noticePeriodDays,
            renewedFromId: source.id,
            createdById: ctx.user.id,
          },
        });
        break;
      } catch (error) {
        if (isUniqueViolation(error) && attempt < 3) continue;
        throw error;
      }
    }

    await db.rentPayment.createMany({
      data: schedule.map((installment) => ({
        companyId,
        leaseId: renewal.id,
        sequence: installment.sequence,
        dueDate: installment.dueDate,
        amount: installment.amount,
      })),
    });

    await writeAuditLog({
      companyId,
      actorId: ctx.user.id,
      action: "lease.renew",
      entityType: "Lease",
      entityId: source.id,
      after: { renewalLease: renewal.leaseNumber, rent: input.rentAmount },
    });
    revalidatePath("/leases");
    revalidatePath(`/leases/${source.id}`);
    return { id: renewal.id };
  },
});

export const deleteLease = createCompanyAction({
  schema: leaseIdSchema,
  permission: "lease:delete",
  handler: async ({ id }, { ctx, db, companyId }) => {
    const lease = await db.lease.findUnique({ where: { id } });
    if (!lease) throw new ActionError("Lease not found.");
    if (lease.status !== "DRAFT") {
      throw new ActionError(
        "Only draft leases can be deleted — terminate active leases instead.",
      );
    }
    await db.lease.delete({ where: { id } });
    await writeAuditLog({
      companyId,
      actorId: ctx.user.id,
      action: "lease.delete",
      entityType: "Lease",
      entityId: id,
      before: { leaseNumber: lease.leaseNumber },
    });
    revalidatePath("/leases");
    return { id };
  },
});

// ---------------------------------------------------------------
// Rent payments
// ---------------------------------------------------------------

export const recordPayment = createCompanyAction({
  schema: recordPaymentSchema,
  permission: "lease:update",
  handler: async ({ id, reference }, { ctx, db, companyId }) => {
    const payment = await db.rentPayment.findUnique({ where: { id } });
    if (!payment) throw new ActionError("Installment not found.");
    if (payment.status === "PAID") return { id };
    if (payment.status === "CANCELLED") {
      throw new ActionError("Cancelled installments cannot be paid.");
    }
    await db.rentPayment.update({
      where: { id },
      data: { status: "PAID", paidAt: new Date(), reference },
    });
    await writeAuditLog({
      companyId,
      actorId: ctx.user.id,
      action: "rent_payment.paid",
      entityType: "RentPayment",
      entityId: id,
      after: { amount: Number(payment.amount), reference },
    });
    await onRentReceived({
      companyId,
      paymentId: id,
      actorId: ctx.user.id,
    });
    revalidatePath(`/leases/${payment.leaseId}`);
    revalidatePath("/leases");
    return { id };
  },
});

export const bouncePayment = createCompanyAction({
  schema: bouncePaymentSchema,
  permission: "lease:update",
  handler: async ({ id, notes }, { ctx, db, companyId }) => {
    const payment = await db.rentPayment.findUnique({ where: { id } });
    if (!payment) throw new ActionError("Installment not found.");
    if (payment.status === "CANCELLED") {
      throw new ActionError("Cancelled installments cannot bounce.");
    }
    await db.rentPayment.update({
      where: { id },
      data: { status: "BOUNCED", paidAt: null, notes },
    });
    await writeAuditLog({
      companyId,
      actorId: ctx.user.id,
      action: "rent_payment.bounced",
      entityType: "RentPayment",
      entityId: id,
      after: { amount: Number(payment.amount), notes },
    });
    revalidatePath(`/leases/${payment.leaseId}`);
    revalidatePath("/leases");
    return { id };
  },
});

export const updatePayment = createCompanyAction({
  schema: updatePaymentSchema,
  permission: "lease:update",
  handler: async ({ id, ...data }, { ctx, db, companyId }) => {
    const payment = await db.rentPayment.findUnique({ where: { id } });
    if (!payment) throw new ActionError("Installment not found.");
    if (payment.status === "PAID" || payment.status === "CANCELLED") {
      throw new ActionError("Only open installments can be edited.");
    }
    await db.rentPayment.update({ where: { id }, data });
    await writeAuditLog({
      companyId,
      actorId: ctx.user.id,
      action: "rent_payment.update",
      entityType: "RentPayment",
      entityId: id,
      before: { amount: Number(payment.amount), method: payment.method },
      after: { amount: data.amount, method: data.method },
    });
    revalidatePath(`/leases/${payment.leaseId}`);
    return { id };
  },
});
