import { z } from "zod";

export const PAYMENT_FREQUENCIES = [
  "MONTHLY",
  "QUARTERLY",
  "SEMI_ANNUAL",
  "ANNUAL",
] as const;
export type PaymentFrequencyValue = (typeof PAYMENT_FREQUENCIES)[number];

export const PAYMENT_METHODS = [
  "CHEQUE",
  "BANK_TRANSFER",
  "CASH",
  "CARD",
  "OTHER",
] as const;

export const LEASE_STATUSES = [
  "DRAFT",
  "ACTIVE",
  "TERMINATED",
  "RENEWED",
] as const;
export type LeaseStatusValue = (typeof LEASE_STATUSES)[number];

const money = (label: string) =>
  z
    .string()
    .optional()
    .transform((v) => (v ? Number(v) : null))
    .refine((v) => v === null || (Number.isFinite(v) && v >= 0), {
      message: `Enter a valid ${label}`,
    });

const dateString = (label: string) =>
  z
    .string()
    .min(1, `${label} is required`)
    .transform((v) => new Date(v))
    .refine((d) => !Number.isNaN(d.getTime()), {
      message: `Enter a valid ${label.toLowerCase()}`,
    });

const leaseFields = {
  unitId: z.string().min(1, "Select a unit"),
  tenantId: z.string().min(1, "Select a tenant"),
  startDate: dateString("Start date"),
  endDate: dateString("End date"),
  rentAmount: z
    .string()
    .min(1, "Rent is required")
    .transform((v) => Number(v))
    .refine((v) => Number.isFinite(v) && v > 0, {
      message: "Enter a valid rent amount",
    }),
  paymentFrequency: z.enum(PAYMENT_FREQUENCIES),
  securityDeposit: money("deposit"),
  commissionAmount: money("commission"),
  noticePeriodDays: z.coerce.number().int().min(0).max(365).default(90),
  notes: z
    .string()
    .max(2000)
    .transform((v) => v || null),
};

export const createLeaseSchema = z
  .object(leaseFields)
  .refine((data) => data.endDate > data.startDate, {
    message: "End date must be after the start date",
    path: ["endDate"],
  });
export type CreateLeaseInput = z.input<typeof createLeaseSchema>;
export type CreateLeaseOutput = z.output<typeof createLeaseSchema>;

export const updateLeaseSchema = z
  .object({ id: z.string().min(1), ...leaseFields })
  .refine((data) => data.endDate > data.startDate, {
    message: "End date must be after the start date",
    path: ["endDate"],
  });
export type UpdateLeaseInput = z.input<typeof updateLeaseSchema>;
export type UpdateLeaseOutput = z.output<typeof updateLeaseSchema>;

export const leaseIdSchema = z.object({ id: z.string().min(1) });

export const terminateLeaseSchema = z.object({
  id: z.string().min(1),
  reason: z
    .string()
    .max(500)
    .transform((v) => v || null),
});

export const renewLeaseSchema = z
  .object({
    id: z.string().min(1),
    startDate: dateString("Start date"),
    endDate: dateString("End date"),
    rentAmount: z
      .string()
      .min(1, "Rent is required")
      .transform((v) => Number(v))
      .refine((v) => Number.isFinite(v) && v > 0, {
        message: "Enter a valid rent amount",
      }),
    paymentFrequency: z.enum(PAYMENT_FREQUENCIES),
  })
  .refine((data) => data.endDate > data.startDate, {
    message: "End date must be after the start date",
    path: ["endDate"],
  });
export type RenewLeaseInput = z.input<typeof renewLeaseSchema>;
export type RenewLeaseOutput = z.output<typeof renewLeaseSchema>;

// ---------------------------------------------------------------
// Rent payments
// ---------------------------------------------------------------

export const recordPaymentSchema = z.object({
  id: z.string().min(1),
  reference: z
    .string()
    .max(120)
    .transform((v) => v || null),
});

export const bouncePaymentSchema = z.object({
  id: z.string().min(1),
  notes: z
    .string()
    .max(500)
    .transform((v) => v || null),
});

export const updatePaymentSchema = z.object({
  id: z.string().min(1),
  method: z.enum(PAYMENT_METHODS),
  chequeNumber: z
    .string()
    .max(60)
    .transform((v) => v || null),
  bankName: z
    .string()
    .max(120)
    .transform((v) => v || null),
  dueDate: dateString("Due date"),
  amount: z
    .string()
    .min(1, "Amount is required")
    .transform((v) => Number(v))
    .refine((v) => Number.isFinite(v) && v > 0, {
      message: "Enter a valid amount",
    }),
});
export type UpdatePaymentInput = z.input<typeof updatePaymentSchema>;
export type UpdatePaymentOutput = z.output<typeof updatePaymentSchema>;
