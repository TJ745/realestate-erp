"use client";

import {
  CheckCircle2,
  Handshake,
  Trash2,
  Trophy,
  XCircle,
} from "lucide-react";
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
import { Checkbox } from "@/components/ui/checkbox";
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
import { Textarea } from "@/components/ui/textarea";
import {
  agreeSale,
  cancelSale,
  completeSale,
  deleteSale,
  startNegotiation,
} from "@/modules/sales/actions";
import type { SaleStatusValue } from "@/modules/sales/schemas";

export function SaleLifecycle({
  saleId,
  saleNumber,
  status,
  offerPrice,
  commissionRate,
  canUpdate,
  canApprove,
  canDelete,
}: {
  saleId: string;
  saleNumber: string;
  status: SaleStatusValue;
  offerPrice: number;
  commissionRate: number | null;
  canUpdate: boolean;
  canApprove: boolean;
  canDelete: boolean;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  const [agreeOpen, setAgreeOpen] = useState(false);
  const [agreedPrice, setAgreedPrice] = useState(offerPrice.toString());
  const [agreementDate, setAgreementDate] = useState(
    new Date().toISOString().slice(0, 10),
  );
  const [rate, setRate] = useState(commissionRate?.toString() ?? "");
  const [fixedCommission, setFixedCommission] = useState("");

  const [completeOpen, setCompleteOpen] = useState(false);
  const [completionDate, setCompletionDate] = useState(
    new Date().toISOString().slice(0, 10),
  );
  const [transferOwnership, setTransferOwnership] = useState(true);

  const [cancelReason, setCancelReason] = useState("");

  async function run(action: () => Promise<{ ok: boolean; error?: string }>) {
    setBusy(true);
    const result = await action();
    setBusy(false);
    if (!result.ok) {
      toast.error(result.error ?? "Something went wrong.");
      return false;
    }
    router.refresh();
    return true;
  }

  return (
    <div className="flex flex-wrap gap-2">
      {status === "OFFER" && canUpdate && (
        <Button
          size="sm"
          variant="outline"
          disabled={busy}
          onClick={() =>
            run(() => startNegotiation({ id: saleId })).then(
              (ok) => ok && toast.success("Moved to negotiation."),
            )
          }
        >
          <Handshake className="size-4" />
          Start negotiation
        </Button>
      )}

      {(status === "OFFER" || status === "NEGOTIATION") && canApprove && (
        <Dialog open={agreeOpen} onOpenChange={setAgreeOpen}>
          <DialogTrigger asChild>
            <Button size="sm">
              <CheckCircle2 className="size-4" />
              Mark agreed
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>Agree {saleNumber}</DialogTitle>
              <DialogDescription>
                Locks the final price, computes commission, and reserves the
                unit.
              </DialogDescription>
            </DialogHeader>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="agree-price">Agreed price</Label>
                <Input
                  id="agree-price"
                  type="number"
                  min={0}
                  value={agreedPrice}
                  onChange={(e) => setAgreedPrice(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="agree-date">Agreement date</Label>
                <Input
                  id="agree-date"
                  type="date"
                  value={agreementDate}
                  onChange={(e) => setAgreementDate(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="agree-rate">Commission rate %</Label>
                <Input
                  id="agree-rate"
                  type="number"
                  min={0}
                  max={100}
                  step="0.1"
                  value={rate}
                  onChange={(e) => setRate(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="agree-fixed">or fixed commission</Label>
                <Input
                  id="agree-fixed"
                  type="number"
                  min={0}
                  value={fixedCommission}
                  onChange={(e) => setFixedCommission(e.target.value)}
                  placeholder="Overrides rate"
                />
              </div>
            </div>
            <DialogFooter>
              <Button
                disabled={busy}
                onClick={() =>
                  run(() =>
                    agreeSale({
                      id: saleId,
                      agreedPrice,
                      agreementDate,
                      commissionRate: rate,
                      commissionAmount: fixedCommission,
                    }),
                  ).then((ok) => {
                    if (ok) {
                      setAgreeOpen(false);
                      toast.success("Sale agreed — unit reserved.");
                    }
                  })
                }
              >
                {busy ? "Saving…" : "Confirm agreement"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}

      {status === "AGREED" && canApprove && (
        <Dialog open={completeOpen} onOpenChange={setCompleteOpen}>
          <DialogTrigger asChild>
            <Button size="sm">
              <Trophy className="size-4" />
              Complete sale
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>Complete {saleNumber}</DialogTitle>
              <DialogDescription>
                Marks the transfer as done and closes the source lead as won.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="complete-date">Completion date</Label>
                <Input
                  id="complete-date"
                  type="date"
                  value={completionDate}
                  onChange={(e) => setCompletionDate(e.target.value)}
                />
              </div>
              <div className="flex items-center gap-2">
                <Checkbox
                  id="transfer-ownership"
                  checked={transferOwnership}
                  onCheckedChange={(checked) =>
                    setTransferOwnership(checked === true)
                  }
                />
                <Label htmlFor="transfer-ownership" className="font-normal">
                  Transfer unit ownership to the buyer and delist it
                </Label>
              </div>
            </div>
            <DialogFooter>
              <Button
                disabled={busy}
                onClick={() =>
                  run(() =>
                    completeSale({
                      id: saleId,
                      completionDate,
                      transferOwnership,
                    }),
                  ).then((ok) => {
                    if (ok) {
                      setCompleteOpen(false);
                      toast.success("Sale completed. Congratulations!");
                    }
                  })
                }
              >
                {busy ? "Saving…" : "Complete sale"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}

      {status !== "COMPLETED" && status !== "CANCELLED" && canUpdate && (
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button variant="outline" size="sm" disabled={busy}>
              <XCircle className="size-4" />
              Cancel sale
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Cancel {saleNumber}?</AlertDialogTitle>
              <AlertDialogDescription>
                Pending payments are cancelled and a reserved unit becomes
                available again.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <Textarea
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              placeholder="Reason (buyer withdrew, financing failed…)"
              rows={2}
            />
            <AlertDialogFooter>
              <AlertDialogCancel>Keep sale</AlertDialogCancel>
              <AlertDialogAction
                onClick={() =>
                  run(() =>
                    cancelSale({ id: saleId, reason: cancelReason }),
                  ).then((ok) => ok && toast.success("Sale cancelled."))
                }
                className="bg-destructive text-white hover:bg-destructive/90"
              >
                Cancel sale
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      )}

      {status === "OFFER" && canDelete && (
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button variant="outline" size="sm" disabled={busy}>
              <Trash2 className="size-4" />
              Delete
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete {saleNumber}?</AlertDialogTitle>
              <AlertDialogDescription>
                Removes the offer and its payment plan permanently.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction
                onClick={() =>
                  run(() => deleteSale({ id: saleId })).then((ok) => {
                    if (ok) {
                      toast.success("Offer deleted.");
                      router.push("/sales");
                    }
                  })
                }
                className="bg-destructive text-white hover:bg-destructive/90"
              >
                Delete offer
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      )}
    </div>
  );
}
