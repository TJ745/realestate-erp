"use client";

import { Zap } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { upsertAutomationRule } from "@/modules/automation/actions";
import type { AutomationTriggerValue } from "@/modules/automation/schemas";

export type RuleState = {
  trigger: AutomationTriggerValue;
  isEnabled: boolean;
  daysBefore: number;
  createRenewal: boolean;
  autoClose: boolean;
};

const META: Record<
  AutomationTriggerValue,
  { title: string; description: string }
> = {
  LEAD_CREATED: {
    title: "Lead created → auto-assign",
    description:
      "Unassigned new leads go to the active member with the fewest open leads, who gets notified. Manual assignment always wins.",
  },
  RENT_RECEIVED: {
    title: "Rent received → receipt + notify",
    description:
      "When an installment is marked paid, the tenant gets an email receipt (needs SMTP) and the managing agent an in-app notification.",
  },
  MAINTENANCE_COMPLETED: {
    title: "Maintenance completed → close ticket",
    description:
      "The managing agent is always notified on completion; optionally auto-close the ticket too (skips the invoice step).",
  },
  LEASE_EXPIRING: {
    title: "Lease expiring → remind + renewal",
    description:
      "Checked every 6 hours. Notifies the managing agent, emails the tenant (needs SMTP), and can pre-create a renewal draft. Runs once per lease.",
  },
};

export function RuleCard({
  rule,
  canManage,
}: {
  rule: RuleState;
  canManage: boolean;
}) {
  const router = useRouter();
  const [state, setState] = useState(rule);
  const [saving, setSaving] = useState(false);
  const meta = META[rule.trigger];
  const dirty = JSON.stringify(state) !== JSON.stringify(rule);

  async function save(next: RuleState) {
    setSaving(true);
    const result = await upsertAutomationRule({
      trigger: next.trigger,
      isEnabled: next.isEnabled,
      daysBefore: next.daysBefore,
      createRenewal: next.createRenewal,
      autoClose: next.autoClose,
    });
    setSaving(false);
    if (!result.ok) {
      toast.error(result.error);
      setState(rule);
      return;
    }
    toast.success(`${meta.title.split(" →")[0]} rule saved.`);
    router.refresh();
  }

  return (
    <Card className={state.isEnabled ? "" : "opacity-80"}>
      <CardHeader className="flex flex-row items-start justify-between gap-3 space-y-0">
        <div className="flex items-start gap-3">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-pink-500/10">
            <Zap className="size-4.5 text-pink-400" />
          </div>
          <div>
            <CardTitle className="text-base">{meta.title}</CardTitle>
            <CardDescription className="mt-1">
              {meta.description}
            </CardDescription>
          </div>
        </div>
        <Switch
          checked={state.isEnabled}
          disabled={!canManage || saving}
          onCheckedChange={(checked) => {
            const next = { ...state, isEnabled: checked };
            setState(next);
            void save(next);
          }}
          aria-label={`Enable ${meta.title}`}
        />
      </CardHeader>
      {(rule.trigger === "LEASE_EXPIRING" ||
        rule.trigger === "MAINTENANCE_COMPLETED") && (
        <CardContent className="space-y-3">
          {rule.trigger === "LEASE_EXPIRING" && (
            <>
              <div className="flex items-center gap-2">
                <Label htmlFor={`days-${rule.trigger}`} className="text-sm">
                  Remind
                </Label>
                <Input
                  id={`days-${rule.trigger}`}
                  type="number"
                  min={1}
                  max={365}
                  value={state.daysBefore}
                  disabled={!canManage}
                  onChange={(e) =>
                    setState((s) => ({
                      ...s,
                      daysBefore: Number(e.target.value) || s.daysBefore,
                    }))
                  }
                  className="h-8 w-20"
                />
                <span className="text-sm text-muted-foreground">
                  days before expiry
                </span>
              </div>
              <div className="flex items-center gap-2">
                <Checkbox
                  id={`renewal-${rule.trigger}`}
                  checked={state.createRenewal}
                  disabled={!canManage}
                  onCheckedChange={(checked) =>
                    setState((s) => ({ ...s, createRenewal: checked === true }))
                  }
                />
                <Label
                  htmlFor={`renewal-${rule.trigger}`}
                  className="text-sm font-normal"
                >
                  Also create a renewal draft automatically
                </Label>
              </div>
            </>
          )}
          {rule.trigger === "MAINTENANCE_COMPLETED" && (
            <div className="flex items-center gap-2">
              <Checkbox
                id={`close-${rule.trigger}`}
                checked={state.autoClose}
                disabled={!canManage}
                onCheckedChange={(checked) =>
                  setState((s) => ({ ...s, autoClose: checked === true }))
                }
              />
              <Label
                htmlFor={`close-${rule.trigger}`}
                className="text-sm font-normal"
              >
                Auto-close tickets on completion
              </Label>
            </div>
          )}
          {canManage && dirty && (
            <Button size="sm" disabled={saving} onClick={() => save(state)}>
              {saving ? "Saving…" : "Save settings"}
            </Button>
          )}
        </CardContent>
      )}
    </Card>
  );
}
