import { z } from "zod";

const branchFields = {
  name: z.string().min(2, "Name must be at least 2 characters").max(120),
  code: z
    .string()
    .min(2, "Code must be 2–8 characters")
    .max(8, "Code must be 2–8 characters")
    .regex(/^[A-Za-z0-9-]+$/, "Letters, numbers, and dashes only")
    .transform((v) => v.toUpperCase()),
  email: z
    .email("Enter a valid email")
    .or(z.literal(""))
    .transform((v) => v || null),
  phone: z.string().max(32).transform((v) => v || null),
  address: z.string().max(255).transform((v) => v || null),
  city: z.string().max(120).transform((v) => v || null),
};

export const createBranchSchema = z.object(branchFields);
export type CreateBranchInput = z.input<typeof createBranchSchema>;

export const updateBranchSchema = z.object({
  id: z.string().min(1),
  ...branchFields,
  status: z.enum(["ACTIVE", "INACTIVE"]),
});
export type UpdateBranchInput = z.input<typeof updateBranchSchema>;
export type UpdateBranchOutput = z.output<typeof updateBranchSchema>;

export const deleteBranchSchema = z.object({ id: z.string().min(1) });
