import { z } from "zod";

import { isValidPermission } from "@/lib/permissions/catalog";

const permissionsField = z
  .array(z.string())
  .refine((list) => list.every(isValidPermission), {
    message: "Unknown permission key",
  })
  .transform((list) => [...new Set(list)]);

export const createRoleSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters").max(60),
  description: z
    .string()
    .max(255)
    .transform((v) => v || null),
  permissions: permissionsField.default([]),
});
export type CreateRoleInput = z.input<typeof createRoleSchema>;
export type CreateRoleOutput = z.output<typeof createRoleSchema>;

export const updateRoleSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(2, "Name must be at least 2 characters").max(60),
  description: z
    .string()
    .max(255)
    .transform((v) => v || null),
  permissions: permissionsField,
});
export type UpdateRoleInput = z.input<typeof updateRoleSchema>;

export const deleteRoleSchema = z.object({ id: z.string().min(1) });
