"use client";

import { GripVertical, MoreHorizontal } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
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
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuPortal,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { formatMoney, timeAgo } from "@/lib/format";
import { assignLead, moveLeadStage } from "@/modules/crm/lead-actions";
import { LEAD_STAGES, type LeadStageValue } from "@/modules/crm/schemas";
import type { LeadCardDto, MemberOption } from "@/modules/crm/types";

const STAGE_META: Record<LeadStageValue, { label: string; dot: string }> = {
  NEW: { label: "New", dot: "bg-sky-400" },
  CONTACTED: { label: "Contacted", dot: "bg-blue-400" },
  QUALIFIED: { label: "Qualified", dot: "bg-violet-400" },
  VIEWING: { label: "Viewing", dot: "bg-amber-400" },
  NEGOTIATION: { label: "Negotiation", dot: "bg-orange-400" },
  WON: { label: "Won", dot: "bg-emerald-400" },
  LOST: { label: "Lost", dot: "bg-red-400" },
};

const PRIORITY_STYLES: Record<LeadCardDto["priority"], string> = {
  LOW: "text-muted-foreground",
  MEDIUM: "text-blue-400",
  HIGH: "text-amber-400",
  URGENT: "text-red-400",
};

function initials(name: string): string {
  return name
    .split(/\s+/)
    .map((part) => part[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

export function LeadBoard({
  leads,
  currency,
  members,
  canUpdate,
  canAssign,
}: {
  leads: LeadCardDto[];
  currency: string;
  members: MemberOption[];
  canUpdate: boolean;
  canAssign: boolean;
}) {
  const router = useRouter();
  // Local copy for optimistic column moves; resynced when the server
  // page re-renders after router.refresh().
  const [board, setBoard] = useState(leads);
  const [dragOver, setDragOver] = useState<LeadStageValue | null>(null);
  const [lostPrompt, setLostPrompt] = useState<LeadCardDto | null>(null);
  const [lostReason, setLostReason] = useState("");

  useEffect(() => setBoard(leads), [leads]);

  async function move(
    lead: LeadCardDto,
    stage: LeadStageValue,
    reason?: string,
  ) {
    if (lead.stage === stage) return;
    if (stage === "LOST" && reason === undefined) {
      setLostPrompt(lead);
      return;
    }
    const previous = board;
    setBoard((current) =>
      current.map((l) =>
        l.id === lead.id
          ? { ...l, stage, stageChangedAt: new Date().toISOString() }
          : l,
      ),
    );
    const result = await moveLeadStage({
      id: lead.id,
      stage,
      lostReason: reason,
    });
    if (!result.ok) {
      setBoard(previous);
      toast.error(result.error);
      return;
    }
    router.refresh();
  }

  async function handleAssign(lead: LeadCardDto, assignedToId: string | null) {
    const result = await assignLead({ id: lead.id, assignedToId });
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    toast.success("Lead reassigned.");
    router.refresh();
  }

  function confirmLost() {
    if (!lostPrompt) return;
    const lead = lostPrompt;
    setLostPrompt(null);
    void move(lead, "LOST", lostReason.trim() || "");
    setLostReason("");
  }

  return (
    <>
      <div className="flex gap-3 overflow-x-auto pb-4">
        {LEAD_STAGES.map((stage) => {
          const meta = STAGE_META[stage];
          const items = board
            .filter((lead) => lead.stage === stage)
            .sort(
              (a, b) =>
                new Date(b.stageChangedAt).getTime() -
                new Date(a.stageChangedAt).getTime(),
            );
          return (
            <div
              key={stage}
              className={cn(
                "flex w-72 shrink-0 flex-col rounded-lg border bg-card/50",
                dragOver === stage && "border-cyan-400/60 bg-cyan-500/5",
              )}
              onDragOver={(e) => {
                if (!canUpdate) return;
                e.preventDefault();
                setDragOver(stage);
              }}
              onDragLeave={() => setDragOver(null)}
              onDrop={(e) => {
                if (!canUpdate) return;
                e.preventDefault();
                setDragOver(null);
                const leadId = e.dataTransfer.getData("text/lead-id");
                const lead = board.find((l) => l.id === leadId);
                if (lead) void move(lead, stage);
              }}
            >
              <div className="flex items-center gap-2 border-b px-3 py-2">
                <span className={cn("size-2 rounded-full", meta.dot)} />
                <span className="text-sm font-medium">{meta.label}</span>
                <span className="ml-auto text-xs text-muted-foreground">
                  {items.length}
                </span>
              </div>
              <div className="flex min-h-24 flex-1 flex-col gap-2 p-2">
                {items.map((lead) => (
                  <div
                    key={lead.id}
                    draggable={canUpdate}
                    onDragStart={(e) =>
                      e.dataTransfer.setData("text/lead-id", lead.id)
                    }
                    className={cn(
                      "group rounded-md border bg-card p-3 shadow-sm",
                      canUpdate && "cursor-grab active:cursor-grabbing",
                    )}
                  >
                    <div className="flex items-start gap-1">
                      {canUpdate && (
                        <GripVertical className="mt-0.5 size-3.5 shrink-0 text-muted-foreground/50" />
                      )}
                      <Link
                        href={`/leads/${lead.id}`}
                        className="min-w-0 flex-1 text-sm font-medium leading-snug hover:underline"
                      >
                        {lead.title}
                      </Link>
                      {(canUpdate || canAssign) && (
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="size-6 opacity-0 group-hover:opacity-100 data-[state=open]:opacity-100"
                            >
                              <MoreHorizontal className="size-3.5" />
                              <span className="sr-only">Lead actions</span>
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem asChild>
                              <Link href={`/leads/${lead.id}`}>Open</Link>
                            </DropdownMenuItem>
                            {canUpdate && (
                              <DropdownMenuSub>
                                <DropdownMenuSubTrigger>
                                  Move to
                                </DropdownMenuSubTrigger>
                                <DropdownMenuPortal>
                                  <DropdownMenuSubContent>
                                    {LEAD_STAGES.filter(
                                      (s) => s !== lead.stage,
                                    ).map((s) => (
                                      <DropdownMenuItem
                                        key={s}
                                        onSelect={() => void move(lead, s)}
                                      >
                                        {STAGE_META[s].label}
                                      </DropdownMenuItem>
                                    ))}
                                  </DropdownMenuSubContent>
                                </DropdownMenuPortal>
                              </DropdownMenuSub>
                            )}
                            {canAssign && (
                              <DropdownMenuSub>
                                <DropdownMenuSubTrigger>
                                  Assign to
                                </DropdownMenuSubTrigger>
                                <DropdownMenuPortal>
                                  <DropdownMenuSubContent>
                                    <DropdownMenuItem
                                      onSelect={() =>
                                        void handleAssign(lead, null)
                                      }
                                    >
                                      Unassigned
                                    </DropdownMenuItem>
                                    {members.map((member) => (
                                      <DropdownMenuItem
                                        key={member.id}
                                        onSelect={() =>
                                          void handleAssign(lead, member.id)
                                        }
                                      >
                                        {member.name}
                                      </DropdownMenuItem>
                                    ))}
                                  </DropdownMenuSubContent>
                                </DropdownMenuPortal>
                              </DropdownMenuSub>
                            )}
                          </DropdownMenuContent>
                        </DropdownMenu>
                      )}
                    </div>
                    <p className="mt-1 truncate text-xs text-muted-foreground">
                      {lead.contactName}
                    </p>
                    {(lead.budgetMin !== null || lead.budgetMax !== null) && (
                      <p className="mt-1 text-xs font-medium">
                        {lead.budgetMin !== null
                          ? formatMoney(lead.budgetMin, currency)
                          : "…"}
                        {" – "}
                        {lead.budgetMax !== null
                          ? formatMoney(lead.budgetMax, currency)
                          : "…"}
                      </p>
                    )}
                    <div className="mt-2 flex items-center gap-2">
                      <Badge
                        variant="outline"
                        className={cn(
                          "px-1.5 text-[10px]",
                          PRIORITY_STYLES[lead.priority],
                        )}
                      >
                        {lead.priority}
                      </Badge>
                      {lead.score > 0 && (
                        <span className="text-[10px] text-muted-foreground">
                          Score {lead.score}
                        </span>
                      )}
                      <span className="ml-auto text-[10px] text-muted-foreground">
                        {timeAgo(lead.stageChangedAt)}
                      </span>
                      {lead.assignedToName && (
                        <Avatar className="size-5">
                          <AvatarImage
                            src={lead.assignedToImage ?? undefined}
                            alt={lead.assignedToName}
                          />
                          <AvatarFallback className="text-[9px]">
                            {initials(lead.assignedToName)}
                          </AvatarFallback>
                        </Avatar>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      <Dialog
        open={Boolean(lostPrompt)}
        onOpenChange={(open) => !open && setLostPrompt(null)}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Mark as lost</DialogTitle>
            <DialogDescription>
              Why was &ldquo;{lostPrompt?.title}&rdquo; lost? This helps your
              pipeline analytics.
            </DialogDescription>
          </DialogHeader>
          <Textarea
            value={lostReason}
            onChange={(e) => setLostReason(e.target.value)}
            placeholder="Budget mismatch, went with competitor, unresponsive…"
            rows={3}
          />
          <DialogFooter>
            <Button variant="outline" onClick={() => setLostPrompt(null)}>
              Cancel
            </Button>
            <Button onClick={confirmLost}>Mark lost</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
