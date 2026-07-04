import { z } from "zod";

export const AUTOMATION_TRIGGERS = [
  "LEAD_CREATED",
  "RENT_RECEIVED",
  "MAINTENANCE_COMPLETED",
  "LEASE_EXPIRING",
] as const;
export type AutomationTriggerValue = (typeof AUTOMATION_TRIGGERS)[number];

export const upsertRuleSchema = z.object({
  trigger: z.enum(AUTOMATION_TRIGGERS),
  isEnabled: z.boolean(),
  daysBefore: z.coerce
    .number()
    .int()
    .min(1, "At least 1 day")
    .max(365, "At most 365 days")
    .optional(),
  createRenewal: z.boolean().optional(),
  autoClose: z.boolean().optional(),
});
export type UpsertRuleInput = z.input<typeof upsertRuleSchema>;
