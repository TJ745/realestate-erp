"use client";

import { Banknote, MoreHorizontal, Pencil } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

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
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";
import { formatDate, formatMoney } from "@/lib/format";
import {
  bouncePayment,
  recordPayment,
  updatePayment,
} from "@/modules/leasing/actions";
import { PAYMENT_METHODS } from "@/modules/leasing/schemas";
import type { RentPaymentRow } from "@/modules/leasing/types";

const STATUS_STYLES: Record<RentPaymentRow["status"], string> = {
  PENDING: "",
  PAID: "border-emerald-400/40 text-emerald-400",
  BOUNCED: "border-red-400/40 text-red-400",
  CANCELLED: "text-muted-foreground",
};

function methodLabel(value: string): string {
  return value
    .split("_")
    .map((part) => part.charAt(0) + part.slice(1).toLowerCase())
    .join(" ");
}

export function PaymentsTable({
  payments,
  currency,
  canManage,
}: {
  payments: RentPaymentRow[];
  currency: string;
  canManage: boolean;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [paying, setPaying] = useState<RentPaymentRow | null>(null);
  const [reference, setReference] = useState("");
  const [editing, setEditing] = useState<RentPaymentRow | null>(null);
  const [editForm, setEditForm] = useState({
    method: "CHEQUE",
    chequeNumber: "",
    bankName: "",
    dueDate: "",
    amount: "",
  });

  async function confirmPaid() {
    if (!paying) return;
    setBusy(true);
    const result = await recordPayment({ id: paying.id, reference });
    setBusy(false);
    setPaying(null);
    setReference("");
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    toast.success("Installment marked paid.");
    router.refresh();
  }

  async function handleBounce(payment: RentPaymentRow) {
    setBusy(true);
    const result = await bouncePayment({ id: payment.id, notes: "" });
    setBusy(false);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    toast.success("Marked as bounced.");
    router.refresh();
  }

  function openEdit(payment: RentPaymentRow) {
    setEditForm({
      method: payment.method,
      chequeNumber: payment.chequeNumber ?? "",
      bankName: payment.bankName ?? "",
      dueDate: payment.dueDate.slice(0, 10),
      amount: payment.amount.toString(),
    });
    setEditing(payment);
  }

  async function confirmEdit() {
    if (!editing) return;
    setBusy(true);
    const result = await updatePayment({
      id: editing.id,
      method: editForm.method as (typeof PAYMENT_METHODS)[number],
      chequeNumber: editForm.chequeNumber,
      bankName: editForm.bankName,
      dueDate: editForm.dueDate,
      amount: editForm.amount,
    });
    setBusy(false);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    setEditing(null);
    toast.success("Installment updated.");
    router.refresh();
  }

  return (
    <>
      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-10">#</TableHead>
              <TableHead>Due</TableHead>
              <TableHead className="text-right">Amount</TableHead>
              <TableHead>Method</TableHead>
              <TableHead>Cheque / Ref</TableHead>
              <TableHead>Status</TableHead>
              {canManage && <TableHead className="w-12" />}
            </TableRow>
          </TableHeader>
          <TableBody>
            {payments.map((payment) => (
              <TableRow
                key={payment.id}
                className={cn(
                  payment.status === "CANCELLED" && "opacity-50",
                )}
              >
                <TableCell className="text-muted-foreground">
                  {payment.sequence}
                </TableCell>
                <TableCell
                  className={cn(
                    "whitespace-nowrap",
                    payment.isOverdue && "font-medium text-red-400",
                  )}
                >
                  {formatDate(payment.dueDate)}
                  {payment.isOverdue && " · overdue"}
                </TableCell>
                <TableCell className="text-right font-medium">
                  {formatMoney(payment.amount, currency)}
                </TableCell>
                <TableCell>{methodLabel(payment.method)}</TableCell>
                <TableCell className="text-muted-foreground">
                  {[
                    payment.chequeNumber &&
                      `#${payment.chequeNumber}${payment.bankName ? ` (${payment.bankName})` : ""}`,
                    payment.reference,
                  ]
                    .filter(Boolean)
                    .join(" · ") || "—"}
                </TableCell>
                <TableCell>
                  <Badge
                    variant="outline"
                    className={STATUS_STYLES[payment.status]}
                  >
                    {payment.status.charAt(0) +
                      payment.status.slice(1).toLowerCase()}
                    {payment.paidAt && ` ${formatDate(payment.paidAt)}`}
                  </Badge>
                </TableCell>
                {canManage && (
                  <TableCell>
                    {(payment.status === "PENDING" ||
                      payment.status === "BOUNCED" ||
                      payment.status === "PAID") && (
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="size-8"
                          >
                            <MoreHorizontal className="size-4" />
                            <span className="sr-only">
                              Installment actions
                            </span>
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          {(payment.status === "PENDING" ||
                            payment.status === "BOUNCED") && (
                            <DropdownMenuItem
                              onSelect={() => setPaying(payment)}
                            >
                              <Banknote className="size-4" />
                              Mark paid
                            </DropdownMenuItem>
                          )}
                          {payment.status === "PENDING" && (
                            <DropdownMenuItem
                              onSelect={() => openEdit(payment)}
                            >
                              <Pencil className="size-4" />
                              Edit details
                            </DropdownMenuItem>
                          )}
                          {(payment.status === "PENDING" ||
                            payment.status === "PAID") && (
                            <DropdownMenuItem
                              variant="destructive"
                              onSelect={() => handleBounce(payment)}
                            >
                              Mark bounced
                            </DropdownMenuItem>
                          )}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    )}
                  </TableCell>
                )}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {/* Mark-paid dialog */}
      <Dialog
        open={Boolean(paying)}
        onOpenChange={(open) => !open && setPaying(null)}
      >
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>
              Mark installment #{paying?.sequence} paid
            </DialogTitle>
            <DialogDescription>
              {paying && formatMoney(paying.amount, currency)} — add a receipt
              or transfer reference (optional).
            </DialogDescription>
          </DialogHeader>
          <Input
            value={reference}
            onChange={(e) => setReference(e.target.value)}
            placeholder="Receipt / transfer reference"
          />
          <DialogFooter>
            <Button onClick={confirmPaid} disabled={busy}>
              {busy ? "Saving…" : "Confirm payment"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit dialog */}
      <Dialog
        open={Boolean(editing)}
        onOpenChange={(open) => !open && setEditing(null)}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Edit installment #{editing?.sequence}</DialogTitle>
            <DialogDescription>
              Adjust cheque details, due date, or amount.
            </DialogDescription>
          </DialogHeader>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="pay-method">Method</Label>
              <Select
                value={editForm.method}
                onValueChange={(v) =>
                  setEditForm((f) => ({ ...f, method: v }))
                }
              >
                <SelectTrigger id="pay-method">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {PAYMENT_METHODS.map((method) => (
                    <SelectItem key={method} value={method}>
                      {methodLabel(method)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="pay-due">Due date</Label>
              <Input
                id="pay-due"
                type="date"
                value={editForm.dueDate}
                onChange={(e) =>
                  setEditForm((f) => ({ ...f, dueDate: e.target.value }))
                }
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="pay-cheque">Cheque number</Label>
              <Input
                id="pay-cheque"
                value={editForm.chequeNumber}
                onChange={(e) =>
                  setEditForm((f) => ({ ...f, chequeNumber: e.target.value }))
                }
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="pay-bank">Bank</Label>
              <Input
                id="pay-bank"
                value={editForm.bankName}
                onChange={(e) =>
                  setEditForm((f) => ({ ...f, bankName: e.target.value }))
                }
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="pay-amount">Amount</Label>
              <Input
                id="pay-amount"
                type="number"
                min={0}
                value={editForm.amount}
                onChange={(e) =>
                  setEditForm((f) => ({ ...f, amount: e.target.value }))
                }
              />
            </div>
          </div>
          <DialogFooter>
            <Button onClick={confirmEdit} disabled={busy}>
              {busy ? "Saving…" : "Save installment"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
