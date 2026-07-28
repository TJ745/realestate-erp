import { z } from "zod";

export const accessRequestSchema = z.object({
  name: z.string().min(1, "Name is required").max(120),
  email: z.email("Enter a valid email"),
  companyName: z.string().min(1, "Company name is required").max(160),
  phone: z
    .string()
    .max(40)
    .optional()
    .transform((v) => (v ? v : null)),
  message: z
    .string()
    .max(2000)
    .optional()
    .transform((v) => (v ? v : null)),
});
export type AccessRequestInput = z.input<typeof accessRequestSchema>;
export type AccessRequestOutput = z.output<typeof accessRequestSchema>;

export const reviewAccessRequestSchema = z.object({
  id: z.string().min(1),
  decision: z.enum(["APPROVED", "REJECTED"]),
});
export type ReviewAccessRequestInput = z.infer<typeof reviewAccessRequestSchema>;

export const updateCompanyStatusSchema = z.object({
  companyId: z.string().min(1),
  status: z.enum(["ACTIVE", "SUSPENDED", "ARCHIVED"]),
});
export type UpdateCompanyStatusInput = z.infer<typeof updateCompanyStatusSchema>;
