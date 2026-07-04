"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { assignLead, moveLeadStage } from "@/modules/crm/lead-actions";
import { LEAD_STAGES, type LeadStageValue } from "@/modules/crm/schemas";
import type { MemberOption } from "@/modules/crm/types";

const STAGE_LABELS: Record<LeadStageValue, string> = {
  NEW: "New",
  CONTACTED: "Contacted",
  QUALIFIED: "Qualified",
  VIEWING: "Viewing",
  NEGOTIATION: "Negotiation",
  WON: "Won",
  LOST: "Lost",
};

const UNASSIGNED = "unassigned";

/** Inline stage + assignee controls used on the lead detail page. */
export function LeadControls({
  leadId,
  stage,
  assignedToId,
  members,
  canUpdate,
  canAssign,
}: {
  leadId: string;
  stage: LeadStageValue;
  assignedToId: string | null;
  members: MemberOption[];
  canUpdate: boolean;
  canAssign: boolean;
}) {
  const router = useRouter();
  const [lostOpen, setLostOpen] = useState(false);
  const [lostReason, setLostReason] = useState("");

  async function handleStage(next: LeadStageValue, reason?: string) {
    if (next === "LOST" && reason === undefined) {
      setLostOpen(true);
      return;
    }
    const result = await moveLeadStage({
      id: leadId,
      stage: next,
      lostReason: reason,
    });
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    toast.success(`Moved to ${STAGE_LABELS[next]}.`);
    router.refresh();
  }

  async function handleAssign(value: string) {
    const result = await assignLead({
      id: leadId,
      assignedToId: value === UNASSIGNED ? null : value,
    });
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    toast.success("Lead reassigned.");
    router.refresh();
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      {canUpdate && (
        <Select
          value={stage}
          onValueChange={(v) => void handleStage(v as LeadStageValue)}
        >
          <SelectTrigger size="sm" className="w-36">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {LEAD_STAGES.map((s) => (
              <SelectItem key={s} value={s}>
                {STAGE_LABELS[s]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}
      {canAssign && (
        <Select
          value={assignedToId ?? UNASSIGNED}
          onValueChange={(v) => void handleAssign(v)}
        >
          <SelectTrigger size="sm" className="w-40">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={UNASSIGNED}>Unassigned</SelectItem>
            {members.map((member) => (
              <SelectItem key={member.id} value={member.id}>
                {member.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}

      <Dialog open={lostOpen} onOpenChange={setLostOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Mark as lost</DialogTitle>
            <DialogDescription>
              Record why this lead was lost.
            </DialogDescription>
          </DialogHeader>
          <Textarea
            value={lostReason}
            onChange={(e) => setLostReason(e.target.value)}
            placeholder="Budget mismatch, went with competitor…"
            rows={3}
          />
          <DialogFooter>
            <Button variant="outline" onClick={() => setLostOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={() => {
                setLostOpen(false);
                void handleStage("LOST", lostReason.trim() || "");
                setLostReason("");
              }}
            >
              Mark lost
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
