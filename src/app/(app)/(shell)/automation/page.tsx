import type { Metadata } from "next";

import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { hasPermission, requirePermission } from "@/lib/auth/session";
import { prisma } from "@/lib/db";
import { formatDateTime } from "@/lib/format";
import type { AutomationConfig } from "@/modules/automation/engine";
import {
  RuleCard,
  type RuleState,
} from "@/modules/automation/components/rule-card";
import { RunSweepButton } from "@/modules/automation/components/run-sweep-button";
import { AUTOMATION_TRIGGERS } from "@/modules/automation/schemas";

export const metadata: Metadata = { title: "Automation" };

const STATUS_STYLES: Record<string, string> = {
  SUCCESS: "border-emerald-400/40 text-emerald-400",
  SKIPPED: "text-muted-foreground",
  FAILED: "border-red-400/40 text-red-400",
};

function triggerLabel(trigger: string): string {
  return trigger
    .split("_")
    .map((part) => part.charAt(0) + part.slice(1).toLowerCase())
    .join(" ");
}

export default async function AutomationPage() {
  const ctx = await requirePermission("automation:view");
  const companyId = ctx.membership.companyId;

  const [rules, runs] = await Promise.all([
    prisma.automationRule.findMany({ where: { companyId } }),
    prisma.automationRun.findMany({
      where: { companyId },
      orderBy: { createdAt: "desc" },
      take: 30,
    }),
  ]);

  const ruleStates: RuleState[] = AUTOMATION_TRIGGERS.map((trigger) => {
    const rule = rules.find((r) => r.trigger === trigger);
    const config = (rule?.config ?? {}) as AutomationConfig;
    return {
      trigger,
      isEnabled: rule?.isEnabled ?? false,
      daysBefore: config.daysBefore ?? 60,
      createRenewal: config.createRenewal ?? false,
      autoClose: config.autoClose ?? false,
    };
  });

  const canManage = hasPermission(ctx, "automation:manage");

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Automation</h1>
          <p className="text-sm text-muted-foreground">
            Workflows that run themselves — toggle a rule, tune its settings.
          </p>
        </div>
        {canManage && <RunSweepButton />}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        {ruleStates.map((rule) => (
          <RuleCard key={rule.trigger} rule={rule} canManage={canManage} />
        ))}
      </div>

      <div className="space-y-3">
        <h2 className="text-base font-semibold">Recent runs</h2>
        {runs.length === 0 ? (
          <p className="rounded-md border border-dashed py-10 text-center text-sm text-muted-foreground">
            No automation activity yet — enable a rule above.
          </p>
        ) : (
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>When</TableHead>
                  <TableHead>Trigger</TableHead>
                  <TableHead>Result</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {runs.map((run) => (
                  <TableRow key={run.id}>
                    <TableCell className="whitespace-nowrap text-muted-foreground">
                      {formatDateTime(run.createdAt)}
                    </TableCell>
                    <TableCell>{triggerLabel(run.trigger)}</TableCell>
                    <TableCell className="max-w-96 truncate">
                      {run.summary}
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant="outline"
                        className={STATUS_STYLES[run.status]}
                      >
                        {run.status.charAt(0) +
                          run.status.slice(1).toLowerCase()}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </div>
    </div>
  );
}
