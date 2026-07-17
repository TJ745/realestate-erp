"use client";

import { Plus } from "lucide-react";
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
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { createPortalRequest } from "@/modules/portal/actions";

const PRIORITIES = ["LOW", "MEDIUM", "HIGH", "URGENT"] as const;

export function PortalRequestDialog({
  leases,
}: {
  leases: { id: string; label: string }[];
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [leaseId, setLeaseId] = useState(leases[0]?.id ?? "");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [priority, setPriority] =
    useState<(typeof PRIORITIES)[number]>("MEDIUM");

  async function submit() {
    setBusy(true);
    const result = await createPortalRequest({
      leaseId,
      title,
      description,
      priority,
    });
    setBusy(false);
    if (!result.ok) {
      toast.error(result.fieldErrors?.title?.[0] ?? result.error);
      return;
    }
    toast.success(`Request ${result.data.ticketNumber} submitted.`);
    setOpen(false);
    setTitle("");
    setDescription("");
    router.refresh();
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm">
          <Plus className="size-4" />
          New request
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Report a maintenance issue</DialogTitle>
          <DialogDescription>
            We&apos;ll review it and keep you posted on progress here.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          {leases.length > 1 && (
            <div className="space-y-2">
              <Label htmlFor="pr-lease">Property</Label>
              <Select value={leaseId} onValueChange={setLeaseId}>
                <SelectTrigger id="pr-lease">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {leases.map((lease) => (
                    <SelectItem key={lease.id} value={lease.id}>
                      {lease.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}
          <div className="space-y-2">
            <Label htmlFor="pr-title">What&apos;s the issue?</Label>
            <Input
              id="pr-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="AC not cooling in the bedroom"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="pr-description">Details</Label>
            <Textarea
              id="pr-description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
              placeholder="When it started, which room, anything you've tried…"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="pr-priority">Urgency</Label>
            <Select
              value={priority}
              onValueChange={(v) =>
                setPriority(v as (typeof PRIORITIES)[number])
              }
            >
              <SelectTrigger id="pr-priority">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {PRIORITIES.map((p) => (
                  <SelectItem key={p} value={p}>
                    {p.charAt(0) + p.slice(1).toLowerCase()}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
        <DialogFooter>
          <Button onClick={submit} disabled={busy || !title.trim() || !leaseId}>
            {busy ? "Submitting…" : "Submit request"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
