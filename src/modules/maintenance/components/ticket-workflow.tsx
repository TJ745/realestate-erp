"use client";

import {
  Ban,
  CheckCircle2,
  CircleCheckBig,
  Hammer,
  Receipt,
  UserCog,
  XCircle,
} from "lucide-react";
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
import {
  approveTicket,
  assignTicket,
  cancelTicket,
  closeTicket,
  completeTicket,
  invoiceTicket,
  rejectTicket,
  startTicket,
} from "@/modules/maintenance/actions";
import type { TicketStatusValue } from "@/modules/maintenance/schemas";
import type {
  TechnicianOption,
  VendorOption,
} from "@/modules/maintenance/types";

const NONE = "none";

type DialogKind =
  | "reject"
  | "assign"
  | "complete"
  | "invoice"
  | "close"
  | "cancel"
  | null;

export function TicketWorkflow({
  ticketId,
  status,
  hasVendor,
  technicians,
  vendors,
  can,
}: {
  ticketId: string;
  status: TicketStatusValue;
  hasVendor: boolean;
  technicians: TechnicianOption[];
  vendors: VendorOption[];
  can: {
    approve: boolean;
    assign: boolean;
    update: boolean;
    complete: boolean;
  };
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [dialog, setDialog] = useState<DialogKind>(null);
  const [reason, setReason] = useState("");
  const [assigneeId, setAssigneeId] = useState("");
  const [vendorId, setVendorId] = useState("");
  const [scheduledAt, setScheduledAt] = useState("");
  const [completionNotes, setCompletionNotes] = useState("");
  const [invoiceNumber, setInvoiceNumber] = useState("");
  const [invoiceAmount, setInvoiceAmount] = useState("");
  const [rating, setRating] = useState("");

  async function run(
    action: () => Promise<{ ok: boolean; error?: string }>,
    successMessage: string,
  ) {
    setBusy(true);
    const result = await action();
    setBusy(false);
    if (!result.ok) {
      toast.error(result.error ?? "Something went wrong.");
      return;
    }
    setDialog(null);
    setReason("");
    toast.success(successMessage);
    router.refresh();
  }

  return (
    <div className="flex flex-wrap gap-2">
      {status === "REQUESTED" && can.approve && (
        <>
          <Button
            size="sm"
            disabled={busy}
            onClick={() =>
              run(() => approveTicket({ id: ticketId }), "Request approved.")
            }
          >
            <CheckCircle2 className="size-4" />
            Approve
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() => setDialog("reject")}
          >
            <XCircle className="size-4" />
            Reject
          </Button>
        </>
      )}

      {(status === "APPROVED" || status === "ASSIGNED") && can.assign && (
        <Button size="sm" onClick={() => setDialog("assign")}>
          <UserCog className="size-4" />
          {status === "ASSIGNED" ? "Reassign" : "Assign"}
        </Button>
      )}

      {status === "ASSIGNED" && can.update && (
        <Button
          size="sm"
          variant="outline"
          disabled={busy}
          onClick={() =>
            run(() => startTicket({ id: ticketId }), "Work started.")
          }
        >
          <Hammer className="size-4" />
          Start work
        </Button>
      )}

      {(status === "ASSIGNED" || status === "IN_PROGRESS") && can.complete && (
        <Button size="sm" onClick={() => setDialog("complete")}>
          <CircleCheckBig className="size-4" />
          Complete
        </Button>
      )}

      {status === "COMPLETED" && can.update && (
        <Button size="sm" onClick={() => setDialog("invoice")}>
          <Receipt className="size-4" />
          Add invoice
        </Button>
      )}

      {(status === "COMPLETED" || status === "INVOICED") && can.update && (
        <Button size="sm" variant="outline" onClick={() => setDialog("close")}>
          Close ticket
        </Button>
      )}

      {["REQUESTED", "APPROVED", "ASSIGNED", "IN_PROGRESS"].includes(status) &&
        can.update && (
          <Button
            size="sm"
            variant="outline"
            onClick={() => setDialog("cancel")}
          >
            <Ban className="size-4" />
            Cancel
          </Button>
        )}

      <Dialog
        open={dialog !== null}
        onOpenChange={(open) => !open && setDialog(null)}
      >
        <DialogContent className="sm:max-w-md">
          {dialog === "reject" && (
            <>
              <DialogHeader>
                <DialogTitle>Reject request</DialogTitle>
                <DialogDescription>
                  Tell the requester why this won&apos;t be actioned.
                </DialogDescription>
              </DialogHeader>
              <Textarea
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Reason"
                rows={2}
              />
              <DialogFooter>
                <Button
                  disabled={busy}
                  onClick={() =>
                    run(
                      () => rejectTicket({ id: ticketId, reason }),
                      "Request rejected.",
                    )
                  }
                >
                  Reject request
                </Button>
              </DialogFooter>
            </>
          )}

          {dialog === "assign" && (
            <>
              <DialogHeader>
                <DialogTitle>Assign the job</DialogTitle>
                <DialogDescription>
                  Pick an internal technician, an external vendor, or both.
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="assign-tech">Technician</Label>
                  <Select
                    value={assigneeId || NONE}
                    onValueChange={(v) => setAssigneeId(v === NONE ? "" : v)}
                  >
                    <SelectTrigger id="assign-tech">
                      <SelectValue placeholder="No technician" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value={NONE}>No technician</SelectItem>
                      {technicians.map((tech) => (
                        <SelectItem key={tech.id} value={tech.id}>
                          {tech.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="assign-vendor">Vendor</Label>
                  <Select
                    value={vendorId || NONE}
                    onValueChange={(v) => setVendorId(v === NONE ? "" : v)}
                  >
                    <SelectTrigger id="assign-vendor">
                      <SelectValue placeholder="No vendor" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value={NONE}>No vendor</SelectItem>
                      {vendors.map((vendor) => (
                        <SelectItem key={vendor.id} value={vendor.id}>
                          {vendor.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="assign-date">Scheduled date</Label>
                  <Input
                    id="assign-date"
                    type="date"
                    value={scheduledAt}
                    onChange={(e) => setScheduledAt(e.target.value)}
                  />
                </div>
              </div>
              <DialogFooter>
                <Button
                  disabled={busy}
                  onClick={() =>
                    run(
                      () =>
                        assignTicket({
                          id: ticketId,
                          assigneeId,
                          vendorId,
                          scheduledAt,
                        }),
                      "Job assigned.",
                    )
                  }
                >
                  Assign job
                </Button>
              </DialogFooter>
            </>
          )}

          {dialog === "complete" && (
            <>
              <DialogHeader>
                <DialogTitle>Complete the job</DialogTitle>
                <DialogDescription>
                  Describe what was done — photos attach once the Documents
                  module lands.
                </DialogDescription>
              </DialogHeader>
              <Textarea
                value={completionNotes}
                onChange={(e) => setCompletionNotes(e.target.value)}
                placeholder="Work performed, parts replaced…"
                rows={3}
              />
              <DialogFooter>
                <Button
                  disabled={busy}
                  onClick={() =>
                    run(
                      () => completeTicket({ id: ticketId, completionNotes }),
                      "Job completed.",
                    )
                  }
                >
                  Mark completed
                </Button>
              </DialogFooter>
            </>
          )}

          {dialog === "invoice" && (
            <>
              <DialogHeader>
                <DialogTitle>Record invoice</DialogTitle>
                <DialogDescription>
                  Lightweight for now — formal invoicing lands with Accounting.
                </DialogDescription>
              </DialogHeader>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="invoice-number">Invoice #</Label>
                  <Input
                    id="invoice-number"
                    value={invoiceNumber}
                    onChange={(e) => setInvoiceNumber(e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="invoice-amount">Amount</Label>
                  <Input
                    id="invoice-amount"
                    type="number"
                    min={0}
                    value={invoiceAmount}
                    onChange={(e) => setInvoiceAmount(e.target.value)}
                  />
                </div>
              </div>
              <DialogFooter>
                <Button
                  disabled={busy}
                  onClick={() =>
                    run(
                      () =>
                        invoiceTicket({
                          id: ticketId,
                          invoiceNumber,
                          invoiceAmount,
                        }),
                      "Invoice recorded.",
                    )
                  }
                >
                  Save invoice
                </Button>
              </DialogFooter>
            </>
          )}

          {dialog === "close" && (
            <>
              <DialogHeader>
                <DialogTitle>Close ticket</DialogTitle>
                <DialogDescription>
                  {hasVendor
                    ? "Rate the vendor's work to build their track record."
                    : "Confirm everything is wrapped up."}
                </DialogDescription>
              </DialogHeader>
              {hasVendor && (
                <div className="space-y-2">
                  <Label htmlFor="close-rating">Vendor rating</Label>
                  <Select value={rating || NONE} onValueChange={(v) => setRating(v === NONE ? "" : v)}>
                    <SelectTrigger id="close-rating">
                      <SelectValue placeholder="No rating" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value={NONE}>No rating</SelectItem>
                      {[5, 4, 3, 2, 1].map((value) => (
                        <SelectItem key={value} value={String(value)}>
                          {"★".repeat(value)}
                          {"☆".repeat(5 - value)} ({value}/5)
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}
              <DialogFooter>
                <Button
                  disabled={busy}
                  onClick={() =>
                    run(
                      () =>
                        closeTicket({ id: ticketId, vendorRating: rating }),
                      "Ticket closed.",
                    )
                  }
                >
                  Close ticket
                </Button>
              </DialogFooter>
            </>
          )}

          {dialog === "cancel" && (
            <>
              <DialogHeader>
                <DialogTitle>Cancel ticket</DialogTitle>
                <DialogDescription>
                  The ticket will be closed without work being done.
                </DialogDescription>
              </DialogHeader>
              <Textarea
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Reason"
                rows={2}
              />
              <DialogFooter>
                <Button
                  variant="destructive"
                  disabled={busy}
                  onClick={() =>
                    run(
                      () => cancelTicket({ id: ticketId, reason }),
                      "Ticket cancelled.",
                    )
                  }
                >
                  Cancel ticket
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
