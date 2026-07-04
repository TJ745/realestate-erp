import { z } from "zod";

import { PAYMENT_METHODS } from "@/modules/leasing/schemas";

export const EXPENSE_CATEGORIES = [
  "UTILITIES",
  "SALARIES",
  "MARKETING",
  "MAINTENANCE",
  "VENDOR_PAYMENT",
  "COMMISSION",
  "RENT",
  "OFFICE",
  "INSURANCE",
  "GOVERNMENT_FEES",
  "OTHER",
] as const;
export type ExpenseCategoryValue = (typeof EXPENSE_CATEGORIES)[number];

export const EXPENSE_STATUSES = [
  "PENDING",
  "APPROVED",
  "PAID",
  "REJECTED",
] as const;
export type ExpenseStatusValue = (typeof EXPENSE_STATUSES)[number];

export const INVOICE_STATUSES = ["DRAFT", "SENT", "PAID", "CANCELLED"] as const;
export type InvoiceStatusValue = (typeof INVOICE_STATUSES)[number];

const optionalId = z
  .string()
  .optional()
  .transform((v) => (v ? v : null));

const dateString = (label: string) =>
  z
    .string()
    .min(1, `${label} is required`)
    .transform((v) => new Date(v))
    .refine((d) => !Number.isNaN(d.getTime()), {
      message: `Enter a valid ${label.toLowerCase()}`,
    });

// ---------------------------------------------------------------
// Expenses
// ---------------------------------------------------------------

const expenseFields = {
  category: z.enum(EXPENSE_CATEGORIES),
  description: z.string().min(2, "Description is required").max(255),
  amount: z
    .string()
    .min(1, "Amount is required")
    .transform((v) => Number(v))
    .refine((v) => Number.isFinite(v) && v > 0, {
      message: "Enter a valid amount",
    }),
  expenseDate: dateString("Date"),
  vendorId: optionalId,
  buildingId: optionalId,
  method: z
    .enum(PAYMENT_METHODS)
    .optional()
    .transform((v) => v ?? null),
  reference: z
    .string()
    .max(120)
    .transform((v) => v || null),
  notes: z
    .string()
    .max(1000)
    .transform((v) => v || null),
};

export const createExpenseSchema = z.object(expenseFields);
export type CreateExpenseInput = z.input<typeof createExpenseSchema>;

export const updateExpenseSchema = z.object({
  id: z.string().min(1),
  ...expenseFields,
});
export type UpdateExpenseInput = z.input<typeof updateExpenseSchema>;
export type UpdateExpenseOutput = z.output<typeof updateExpenseSchema>;

export const expenseIdSchema = z.object({ id: z.string().min(1) });

export const rejectExpenseSchema = z.object({
  id: z.string().min(1),
  reason: z
    .string()
    .max(500)
    .transform((v) => v || null),
});

export const payExpenseSchema = z.object({
  id: z.string().min(1),
  method: z.enum(PAYMENT_METHODS),
  reference: z
    .string()
    .max(120)
    .transform((v) => v || null),
});

// ---------------------------------------------------------------
// Invoices
// ---------------------------------------------------------------

export const lineItemSchema = z.object({
  description: z.string().min(1, "Description required").max(255),
  quantity: z.coerce.number().positive("Qty must be positive"),
  unitPrice: z.coerce.number().min(0, "Price must be ≥ 0"),
});
export type LineItem = z.output<typeof lineItemSchema>;

const invoiceFields = {
  contactId: z.string().min(1, "Select who to bill"),
  title: z
    .string()
    .max(160)
    .transform((v) => v || null),
  lineItems: z
    .array(lineItemSchema)
    .min(1, "Add at least one line item")
    .max(50),
  taxRate: z
    .string()
    .optional()
    .transform((v) => (v ? Number(v) : null))
    .refine((v) => v === null || (Number.isFinite(v) && v >= 0 && v <= 100), {
      message: "Tax rate must be 0–100%",
    }),
  issueDate: dateString("Issue date"),
  dueDate: dateString("Due date"),
  notes: z
    .string()
    .max(1000)
    .transform((v) => v || null),
};

export const createInvoiceSchema = z.object(invoiceFields);
export type CreateInvoiceInput = z.input<typeof createInvoiceSchema>;

export const updateInvoiceSchema = z.object({
  id: z.string().min(1),
  ...invoiceFields,
});
export type UpdateInvoiceInput = z.input<typeof updateInvoiceSchema>;
export type UpdateInvoiceOutput = z.output<typeof updateInvoiceSchema>;

export const invoiceIdSchema = z.object({ id: z.string().min(1) });

export const payInvoiceSchema = z.object({
  id: z.string().min(1),
  method: z.enum(PAYMENT_METHODS),
  reference: z
    .string()
    .max(120)
    .transform((v) => v || null),
});
