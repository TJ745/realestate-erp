"use client";

import { CheckCircle2, RefreshCw, Trash2, XCircle } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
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
import {
  activateLease,
  deleteLease,
  renewLease,
  terminateLease,
} from "@/modules/leasing/actions";
import {
  PAYMENT_FREQUENCIES,
  type LeaseStatusValue,
  type PaymentFrequencyValue,
} from "@/modules/leasing/schemas";

export function LeaseLifecycle({
  leaseId,
  leaseNumber,
  status,
  endDate,
  rentAmount,
  paymentFrequency,
  canUpdate,
  canDelete,
  canTerminate,
  canRenew,
  hasRenewal,
}: {
  leaseId: string;
  leaseNumber: string;
  status: LeaseStatusValue;
  endDate: string;
  rentAmount: number;
  paymentFrequency: PaymentFrequencyValue;
  canUpdate: boolean;
  canDelete: boolean;
  canTerminate: boolean;
  canRenew: boolean;
  hasRenewal: boolean;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [terminateReason, setTerminateReason] = useState("");
  const [renewOpen, setRenewOpen] = useState(false);

  // Renewal defaults: starts the day after expiry, same length as remaining precision isn't needed — 1 year.
  const nextStart = new Date(endDate);
  nextStart.setDate(nextStart.getDate() + 1);
  const nextEnd = new Date(nextStart);
  nextEnd.setFullYear(nextEnd.getFullYear() + 1);
  const [renewStart, setRenewStart] = useState(
    nextStart.toISOString().slice(0, 10),
  );
  const [renewEnd, setRenewEnd] = useState(nextEnd.toISOString().slice(0, 10));
  const [renewRent, setRenewRent] = useState(rentAmount.toString());
  const [renewFrequency, setRenewFrequency] =
    useState<PaymentFrequencyValue>(paymentFrequency);

  async function handleActivate() {
    setBusy(true);
    const result = await activateLease({ id: leaseId });
    setBusy(false);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    toast.success("Lease activated — unit marked occupied.");
    router.refresh();
  }

  async function handleDelete() {
    setBusy(true);
    const result = await deleteLease({ id: leaseId });
    setBusy(false);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    toast.success("Draft lease deleted.");
    router.push("/leases");
    router.refresh();
  }

  async function handleTerminate() {
    setBusy(true);
    const result = await terminateLease({
      id: leaseId,
      reason: terminateReason,
    });
    setBusy(false);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    toast.success("Lease terminated — unit is available again.");
    router.refresh();
  }

  async function handleRenew() {
    setBusy(true);
    const result = await renewLease({
      id: leaseId,
      startDate: renewStart,
      endDate: renewEnd,
      rentAmount: renewRent,
      paymentFrequency: renewFrequency,
    });
    setBusy(false);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    setRenewOpen(false);
    toast.success("Renewal draft created.");
    router.push(`/leases/${result.data.id}`);
    router.refresh();
  }

  return (
    <div className="flex flex-wrap gap-2">
      {status === "DRAFT" && canUpdate && (
        <Button size="sm" onClick={handleActivate} disabled={busy}>
          <CheckCircle2 className="size-4" />
          Activate
        </Button>
      )}
      {status === "DRAFT" && canDelete && (
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button variant="outline" size="sm" disabled={busy}>
              <Trash2 className="size-4" />
              Delete draft
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete {leaseNumber}?</AlertDialogTitle>
              <AlertDialogDescription>
                The draft and its rent schedule will be removed permanently.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction
                onClick={handleDelete}
                className="bg-destructive text-white hover:bg-destructive/90"
              >
                Delete draft
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      )}

      {status === "ACTIVE" && canRenew && !hasRenewal && (
        <Dialog open={renewOpen} onOpenChange={setRenewOpen}>
          <DialogTrigger asChild>
            <Button size="sm">
              <RefreshCw className="size-4" />
              Renew
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>Renew {leaseNumber}</DialogTitle>
              <DialogDescription>
                Creates a linked draft lease. Activating it closes this one as
                renewed.
              </DialogDescription>
            </DialogHeader>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="renew-start">Start</Label>
                <Input
                  id="renew-start"
                  type="date"
                  value={renewStart}
                  onChange={(e) => setRenewStart(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="renew-end">End</Label>
                <Input
                  id="renew-end"
                  type="date"
                  value={renewEnd}
                  onChange={(e) => setRenewEnd(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="renew-rent">Rent (full term)</Label>
                <Input
                  id="renew-rent"
                  type="number"
                  min={0}
                  value={renewRent}
                  onChange={(e) => setRenewRent(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="renew-frequency">Payments</Label>
                <Select
                  value={renewFrequency}
                  onValueChange={(v) =>
                    setRenewFrequency(v as PaymentFrequencyValue)
                  }
                >
                  <SelectTrigger id="renew-frequency">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {PAYMENT_FREQUENCIES.map((frequency) => (
                      <SelectItem key={frequency} value={frequency}>
                        {frequency.charAt(0) +
                          frequency.slice(1).toLowerCase().replace("_", "-")}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <DialogFooter>
              <Button onClick={handleRenew} disabled={busy}>
                {busy ? "Creating…" : "Create renewal draft"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}

      {status === "ACTIVE" && canTerminate && (
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button variant="outline" size="sm" disabled={busy}>
              <XCircle className="size-4" />
              Terminate
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Terminate {leaseNumber}?</AlertDialogTitle>
              <AlertDialogDescription>
                Pending installments are cancelled and the unit becomes
                available. This cannot be undone.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <Textarea
              value={terminateReason}
              onChange={(e) => setTerminateReason(e.target.value)}
              placeholder="Reason (early exit, non-payment, mutual agreement…)"
              rows={2}
            />
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction
                onClick={handleTerminate}
                className="bg-destructive text-white hover:bg-destructive/90"
              >
                Terminate lease
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      )}
    </div>
  );
}
