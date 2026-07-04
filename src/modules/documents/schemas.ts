import { z } from "zod";

export const DOCUMENT_CATEGORIES = [
  "CONTRACT",
  "EMIRATES_ID",
  "PASSPORT",
  "TITLE_DEED",
  "CHEQUE",
  "LICENSE",
  "INVOICE",
  "PHOTO",
  "OTHER",
] as const;
export type DocumentCategoryValue = (typeof DOCUMENT_CATEGORIES)[number];

export const DOCUMENT_LINK_TYPES = [
  "NONE",
  "CONTACT",
  "BUILDING",
  "UNIT",
  "LEASE",
  "SALE",
  "TICKET",
  "EMPLOYEE",
] as const;
export type DocumentLinkTypeValue = (typeof DOCUMENT_LINK_TYPES)[number];

const metadataFields = {
  name: z.string().min(1, "Name is required").max(200),
  category: z.enum(DOCUMENT_CATEGORIES),
  expiryDate: z
    .string()
    .optional()
    .transform((v) => (v ? new Date(v) : null)),
  linkedType: z.enum(DOCUMENT_LINK_TYPES),
  linkedId: z
    .string()
    .optional()
    .transform((v) => (v ? v : null)),
  notes: z
    .string()
    .max(1000)
    .transform((v) => v || null),
};

export const createDocumentSchema = z
  .object({
    ...metadataFields,
    fileKey: z.string().min(1, "Upload a file first"),
    fileUrl: z.url("Upload a file first"),
    fileType: z
      .string()
      .max(120)
      .optional()
      .transform((v) => v || null),
    fileSize: z.coerce
      .number()
      .int()
      .positive()
      .optional()
      .transform((v) => v ?? null),
  })
  .refine((data) => data.linkedType === "NONE" || data.linkedId, {
    message: "Pick the record to link",
    path: ["linkedId"],
  });
export type CreateDocumentInput = z.input<typeof createDocumentSchema>;

export const updateDocumentSchema = z
  .object({ id: z.string().min(1), ...metadataFields })
  .refine((data) => data.linkedType === "NONE" || data.linkedId, {
    message: "Pick the record to link",
    path: ["linkedId"],
  });
export type UpdateDocumentInput = z.input<typeof updateDocumentSchema>;
export type UpdateDocumentOutput = z.output<typeof updateDocumentSchema>;

export const deleteDocumentSchema = z.object({ id: z.string().min(1) });
