import { z } from "zod";

export const createCompanySchema = z.object({
  name: z
    .string()
    .min(2, "Company name must be at least 2 characters")
    .max(120, "Company name must be at most 120 characters"),
  country: z.string().length(2, "Use a 2-letter country code").default("AE"),
  currency: z.string().length(3, "Use a 3-letter currency code").default("AED"),
  timezone: z.string().min(1).default("Asia/Dubai"),
  branchName: z
    .string()
    .min(2, "Branch name must be at least 2 characters")
    .max(120)
    .default("Head Office"),
});

export type CreateCompanyInput = z.input<typeof createCompanySchema>;

export const updateCompanySchema = z.object({
  name: z.string().min(2).max(120),
  email: z.email("Enter a valid email").or(z.literal("")).transform((v) => v || null),
  phone: z.string().max(32).transform((v) => v || null),
  website: z.url("Enter a valid URL").or(z.literal("")).transform((v) => v || null),
  address: z.string().max(255).transform((v) => v || null),
  city: z.string().max(120).transform((v) => v || null),
  country: z.string().length(2, "Use a 2-letter country code"),
  currency: z.string().length(3, "Use a 3-letter currency code"),
  timezone: z.string().min(1),
});

export type UpdateCompanyInput = z.input<typeof updateCompanySchema>;
export type UpdateCompanyOutput = z.output<typeof updateCompanySchema>;
