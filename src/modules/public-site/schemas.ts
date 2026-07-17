import { z } from "zod";

export const submitPropertyInquirySchema = z.object({
  unitId: z.string().min(1),
  name: z.string().min(1, "Name is required").max(120),
  email: z.email("Enter a valid email"),
  phone: z
    .string()
    .max(40)
    .optional()
    .transform((v) => (v ? v : null)),
  message: z.string().min(1, "Message is required").max(2000),
});
export type SubmitPropertyInquiryInput = z.input<
  typeof submitPropertyInquirySchema
>;
export type SubmitPropertyInquiryOutput = z.output<
  typeof submitPropertyInquirySchema
>;
