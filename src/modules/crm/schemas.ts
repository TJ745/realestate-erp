import { z } from "zod";

// ---------------------------------------------------------------
// Contacts
// ---------------------------------------------------------------

export const CONTACT_TYPES = [
  "BUYER",
  "SELLER",
  "INVESTOR",
  "LANDLORD",
  "TENANT",
  "CORPORATE",
] as const;

const contactFields = {
  firstName: z.string().min(1, "First name is required").max(80),
  lastName: z.string().min(1, "Last name is required").max(80),
  types: z
    .array(z.enum(CONTACT_TYPES))
    .min(1, "Pick at least one contact type"),
  email: z
    .email("Enter a valid email")
    .or(z.literal(""))
    .transform((v) => v || null),
  phone: z.string().max(32).transform((v) => v || null),
  whatsapp: z.string().max(32).transform((v) => v || null),
  organization: z.string().max(120).transform((v) => v || null),
  jobTitle: z.string().max(120).transform((v) => v || null),
  nationality: z.string().max(80).transform((v) => v || null),
  address: z.string().max(255).transform((v) => v || null),
  city: z.string().max(120).transform((v) => v || null),
  source: z.string().max(80).transform((v) => v || null),
  tags: z
    .string()
    .transform((v) =>
      v
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean)
        .slice(0, 20),
    ),
  assignedToId: z
    .string()
    .optional()
    .transform((v) => (v ? v : null)),
  branchId: z
    .string()
    .optional()
    .transform((v) => (v ? v : null)),
};

export const createContactSchema = z.object(contactFields);
export type CreateContactInput = z.input<typeof createContactSchema>;

export const updateContactSchema = z.object({
  id: z.string().min(1),
  ...contactFields,
});
export type UpdateContactInput = z.input<typeof updateContactSchema>;
export type UpdateContactOutput = z.output<typeof updateContactSchema>;

export const archiveContactSchema = z.object({
  id: z.string().min(1),
  archived: z.boolean(),
});

// ---------------------------------------------------------------
// Leads
// ---------------------------------------------------------------

export const LEAD_STAGES = [
  "NEW",
  "CONTACTED",
  "QUALIFIED",
  "VIEWING",
  "NEGOTIATION",
  "WON",
  "LOST",
] as const;
export type LeadStageValue = (typeof LEAD_STAGES)[number];

export const LEAD_PRIORITIES = ["LOW", "MEDIUM", "HIGH", "URGENT"] as const;
export const LEAD_INTERESTS = ["BUY", "RENT", "SELL", "INVEST"] as const;

const leadFields = {
  title: z.string().min(2, "Title is required").max(160),
  contactId: z.string().min(1, "Select a contact"),
  interest: z.enum(LEAD_INTERESTS),
  priority: z.enum(LEAD_PRIORITIES),
  budgetMin: z
    .string()
    .optional()
    .transform((v) => (v ? Number(v) : null))
    .refine((v) => v === null || (Number.isFinite(v) && v >= 0), {
      message: "Enter a valid amount",
    }),
  budgetMax: z
    .string()
    .optional()
    .transform((v) => (v ? Number(v) : null))
    .refine((v) => v === null || (Number.isFinite(v) && v >= 0), {
      message: "Enter a valid amount",
    }),
  source: z.string().max(80).optional().transform((v) => v || null),
  score: z.coerce.number().int().min(0).max(100).default(0),
  expectedCloseDate: z
    .string()
    .optional()
    .transform((v) => (v ? new Date(v) : null)),
  assignedToId: z
    .string()
    .optional()
    .transform((v) => (v ? v : null)),
  branchId: z
    .string()
    .optional()
    .transform((v) => (v ? v : null)),
};

export const createLeadSchema = z.object(leadFields);
export type CreateLeadInput = z.input<typeof createLeadSchema>;

export const updateLeadSchema = z.object({
  id: z.string().min(1),
  ...leadFields,
});
export type UpdateLeadInput = z.input<typeof updateLeadSchema>;
export type UpdateLeadOutput = z.output<typeof updateLeadSchema>;

export const moveLeadStageSchema = z.object({
  id: z.string().min(1),
  stage: z.enum(LEAD_STAGES),
  lostReason: z
    .string()
    .max(255)
    .optional()
    .transform((v) => v || null),
});

export const assignLeadSchema = z.object({
  id: z.string().min(1),
  assignedToId: z
    .string()
    .nullable()
    .transform((v) => (v ? v : null)),
});

// ---------------------------------------------------------------
// Activities
// ---------------------------------------------------------------

export const LOGGABLE_ACTIVITY_TYPES = [
  "NOTE",
  "CALL",
  "EMAIL",
  "WHATSAPP",
  "MEETING",
  "TASK",
] as const;

export const createActivitySchema = z
  .object({
    contactId: z.string().optional(),
    leadId: z.string().optional(),
    type: z.enum(LOGGABLE_ACTIVITY_TYPES),
    content: z.string().min(1, "Write something first").max(4000),
    dueAt: z
      .string()
      .optional()
      .transform((v) => (v ? new Date(v) : null)),
  })
  .refine((data) => data.contactId || data.leadId, {
    message: "Activity must attach to a contact or a lead",
    path: ["contactId"],
  })
  .refine((data) => data.type !== "TASK" || data.dueAt, {
    message: "Follow-up tasks need a due date",
    path: ["dueAt"],
  });
export type CreateActivityInput = z.input<typeof createActivitySchema>;

export const completeTaskSchema = z.object({ id: z.string().min(1) });
