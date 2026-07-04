import { z } from "zod";

import { PAYMENT_METHODS } from "@/modules/leasing/schemas";

export const SALE_STATUSES = [
  "OFFER",
  "NEGOTIATION",
  "AGREED",
  "COMPLETED",
  "CANCELLED",
] as const;
export type SaleStatusValue = (typeof SALE_STATUSES)[number];

const optionalId = z
  .string()
  .optional()
  .transform((v) => (v ? v : null));

const requiredMoney = (label: string) =>
  z
    .string()
    .min(1, `${label} is required`)
    .transform((v) => Number(v))
    .refine((v) => Number.isFinite(v) && v > 0, {
      message: `Enter a valid ${label.toLowerCase()}`,
    });

const optionalMoney = (label: string) =>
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

const saleFields = {
  unitId: z.string().min(1, "Select a unit"),
  buyerId: z.string().min(1, "Select a buyer"),
  leadId: optionalId,
  agentId: optionalId,
  offerPrice: requiredMoney("Offer price"),
  commissionRate: z
    .string()
    .optional()
    .transform((v) => (v ? Number(v) : null))
    .refine((v) => v === null || (Number.isFinite(v) && v >= 0 && v <= 100), {
      message: "Rate must be 0–100%",
    }),
  notes: z
    .string()
    .max(2000)
    .transform((v) => v || null),
};

export const createSaleSchema = z.object(saleFields);
export type CreateSaleInput = z.input<typeof createSaleSchema>;

export const updateSaleSchema = z.object({
  id: z.string().min(1),
  ...saleFields,
});
export type UpdateSaleInput = z.input<typeof updateSaleSchema>;
export type UpdateSaleOutput = z.output<typeof updateSaleSchema>;

export const saleIdSchema = z.object({ id: z.string().min(1) });

export const startNegotiationSchema = saleIdSchema;

export const agreeSaleSchema = z.object({
  id: z.string().min(1),
  agreedPrice: requiredMoney("Agreed price"),
  agreementDate: dateString("Agreement date"),
  commissionRate: z
    .string()
    .optional()
    .transform((v) => (v ? Number(v) : null))
    .refine((v) => v === null || (Number.isFinite(v) && v >= 0 && v <= 100), {
      message: "Rate must be 0–100%",
    }),
  commissionAmount: optionalMoney("commission"),
});
export type AgreeSaleInput = z.input<typeof agreeSaleSchema>;

export const completeSaleSchema = z.object({
  id: z.string().min(1),
  completionDate: dateString("Completion date"),
  transferOwnership: z.boolean().default(true),
});

export const cancelSaleSchema = z.object({
  id: z.string().min(1),
  reason: z
    .string()
    .max(500)
    .transform((v) => v || null),
});

// ---------------------------------------------------------------
// Payment plan
// ---------------------------------------------------------------

const paymentFields = {
  label: z
    .string()
    .max(80)
    .transform((v) => v || null),
  dueDate: dateString("Due date"),
  amount: requiredMoney("Amount"),
  method: z.enum(PAYMENT_METHODS),
  chequeNumber: z
    .string()
    .max(60)
    .transform((v) => v || null),
  bankName: z
    .string()
    .max(120)
    .transform((v) => v || null),
};

export const addSalePaymentSchema = z.object({
  saleId: z.string().min(1),
  ...paymentFields,
});
export type AddSalePaymentInput = z.input<typeof addSalePaymentSchema>;

export const updateSalePaymentSchema = z.object({
  id: z.string().min(1),
  ...paymentFields,
});
export type UpdateSalePaymentInput = z.input<typeof updateSalePaymentSchema>;

export const recordSalePaymentSchema = z.object({
  id: z.string().min(1),
  reference: z
    .string()
    .max(120)
    .transform((v) => v || null),
});

export const bounceSalePaymentSchema = z.object({
  id: z.string().min(1),
  notes: z
    .string()
    .max(500)
    .transform((v) => v || null),
});

export const deleteSalePaymentSchema = z.object({ id: z.string().min(1) });
