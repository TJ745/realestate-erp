"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { writeAuditLog } from "@/lib/audit";
import { createCompanyAction } from "@/lib/safe-action";
import {
  runLeaseExpirySweep,
  type AutomationConfig,
} from "@/modules/automation/engine";
import { upsertRuleSchema } from "@/modules/automation/schemas";

export const upsertAutomationRule = createCompanyAction({
  schema: upsertRuleSchema,
  permission: "automation:manage",
  handler: async (input, { ctx, db, companyId }) => {
    const config: AutomationConfig = {
      ...(input.daysBefore !== undefined ? { daysBefore: input.daysBefore } : {}),
      ...(input.createRenewal !== undefined
        ? { createRenewal: input.createRenewal }
        : {}),
      ...(input.autoClose !== undefined ? { autoClose: input.autoClose } : {}),
    };
    const rule = await db.automationRule.upsert({
      where: {
        companyId_trigger: { companyId, trigger: input.trigger },
      },
      create: {
        companyId,
        trigger: input.trigger,
        isEnabled: input.isEnabled,
        config,
      },
      update: { isEnabled: input.isEnabled, config },
    });
    await writeAuditLog({
      companyId,
      actorId: ctx.user.id,
      action: "automation.rule_update",
      entityType: "AutomationRule",
      entityId: rule.id,
      after: { trigger: input.trigger, enabled: input.isEnabled, ...config },
    });
    revalidatePath("/settings/automation");
    return { id: rule.id };
  },
});

/** Manual trigger for the scheduled lease-expiry check. */
export const runSweepNow = createCompanyAction({
  schema: z.object({}),
  permission: "automation:manage",
  handler: async (_input, { ctx, companyId }) => {
    const result = await runLeaseExpirySweep(companyId);
    await writeAuditLog({
      companyId,
      actorId: ctx.user.id,
      action: "automation.sweep_run",
      entityType: "AutomationRule",
      after: { processed: result.processed },
    });
    revalidatePath("/settings/automation");
    return result;
  },
});
