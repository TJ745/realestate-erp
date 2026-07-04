import { z } from "zod";

export const SERVICE_CATEGORIES = [
  "GENERAL",
  "ELECTRICAL",
  "PLUMBING",
  "HVAC",
  "CLEANING",
  "SECURITY",
  "LANDSCAPING",
  "PAINTING",
  "PEST_CONTROL",
  "CONTRACTOR",
  "OTHER",
] as const;
export type ServiceCategoryValue = (typeof SERVICE_CATEGORIES)[number];

export const TICKET_PRIORITIES = ["LOW", "MEDIUM", "HIGH", "URGENT"] as const;

export const TICKET_STATUSES = [
  "REQUESTED",
  "APPROVED",
  "ASSIGNED",
  "IN_PROGRESS",
  "COMPLETED",
  "INVOICED",
  "CLOSED",
  "REJECTED",
  "CANCELLED",
] as const;
export type TicketStatusValue = (typeof TICKET_STATUSES)[number];

const optionalId = z
  .string()
  .optional()
  .transform((v) => (v ? v : null));

const ticketFields = {
  title: z.string().min(3, "Title must be at least 3 characters").max(160),
  description: z
    .string()
    .max(4000)
    .transform((v) => v || null),
  category: z.enum(SERVICE_CATEGORIES),
  priority: z.enum(TICKET_PRIORITIES),
  buildingId: optionalId,
  unitId: optionalId,
  tenantContactId: optionalId,
  scheduledAt: z
    .string()
    .optional()
    .transform((v) => (v ? new Date(v) : null)),
};

export const createTicketSchema = z
  .object(ticketFields)
  .refine((data) => data.buildingId || data.unitId, {
    message: "Pick a building or a unit",
    path: ["buildingId"],
  });
export type CreateTicketInput = z.input<typeof createTicketSchema>;

export const updateTicketSchema = z
  .object({ id: z.string().min(1), ...ticketFields })
  .refine((data) => data.buildingId || data.unitId, {
    message: "Pick a building or a unit",
    path: ["buildingId"],
  });
export type UpdateTicketInput = z.input<typeof updateTicketSchema>;
export type UpdateTicketOutput = z.output<typeof updateTicketSchema>;

export const ticketIdSchema = z.object({ id: z.string().min(1) });

export const rejectTicketSchema = z.object({
  id: z.string().min(1),
  reason: z
    .string()
    .max(500)
    .transform((v) => v || null),
});

export const cancelTicketSchema = rejectTicketSchema;

export const assignTicketSchema = z
  .object({
    id: z.string().min(1),
    assigneeId: optionalId,
    vendorId: optionalId,
    scheduledAt: z
      .string()
      .optional()
      .transform((v) => (v ? new Date(v) : null)),
  })
  .refine((data) => data.assigneeId || data.vendorId, {
    message: "Assign a technician or a vendor",
    path: ["assigneeId"],
  });
export type AssignTicketInput = z.input<typeof assignTicketSchema>;

export const completeTicketSchema = z.object({
  id: z.string().min(1),
  completionNotes: z
    .string()
    .max(2000)
    .transform((v) => v || null),
});

export const invoiceTicketSchema = z.object({
  id: z.string().min(1),
  invoiceNumber: z
    .string()
    .max(60)
    .transform((v) => v || null),
  invoiceAmount: z
    .string()
    .min(1, "Amount is required")
    .transform((v) => Number(v))
    .refine((v) => Number.isFinite(v) && v >= 0, {
      message: "Enter a valid amount",
    }),
});

export const closeTicketSchema = z.object({
  id: z.string().min(1),
  vendorRating: z
    .string()
    .optional()
    .transform((v) => (v ? Number.parseInt(v, 10) : null))
    .refine((v) => v === null || (v >= 1 && v <= 5), {
      message: "Rating must be 1–5",
    }),
});

export const addTicketUpdateSchema = z.object({
  ticketId: z.string().min(1),
  content: z.string().min(1, "Write something first").max(2000),
});

// ---------------------------------------------------------------
// Vendors
// ---------------------------------------------------------------

export const VENDOR_STATUSES = ["ACTIVE", "INACTIVE"] as const;

const vendorFields = {
  name: z.string().min(2, "Name must be at least 2 characters").max(160),
  category: z.enum(SERVICE_CATEGORIES),
  contactPerson: z.string().max(120).transform((v) => v || null),
  email: z
    .email("Enter a valid email")
    .or(z.literal(""))
    .transform((v) => v || null),
  phone: z.string().max(32).transform((v) => v || null),
  address: z.string().max(255).transform((v) => v || null),
  taxNumber: z.string().max(60).transform((v) => v || null),
  notes: z.string().max(1000).transform((v) => v || null),
};

export const createVendorSchema = z.object(vendorFields);
export type CreateVendorInput = z.input<typeof createVendorSchema>;

export const updateVendorSchema = z.object({
  id: z.string().min(1),
  ...vendorFields,
  status: z.enum(VENDOR_STATUSES),
});
export type UpdateVendorInput = z.input<typeof updateVendorSchema>;
export type UpdateVendorOutput = z.output<typeof updateVendorSchema>;

export const deleteVendorSchema = z.object({ id: z.string().min(1) });
