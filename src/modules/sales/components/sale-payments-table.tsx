"use client";

import { Banknote, MoreHorizontal, Pencil, Plus, Trash2 } from "lucide-react";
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
import { EmptyState } from "@/components/ui/empty-state";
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
import { PAYMENT_METHODS } from "@/modules/leasing/schemas";
import {
  addSalePayment,
  bounceSalePayment,
  deleteSalePayment,
  recordSalePayment,
  updateSalePayment,
} from "@/modules/sales/actions";
import type { SalePaymentRow } from "@/modules/sales/types";

const STATUS_STYLES: Record<SalePaymentRow["status"], string> = {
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

type PaymentForm = {
  label: string;
  dueDate: string;
  amount: string;
  method: string;
  chequeNumber: string;
  bankName: string;
};

const EMPTY_FORM: PaymentForm = {
  label: "",
  dueDate: "",
  amount: "",
  method: "BANK_TRANSFER",
  chequeNumber: "",
  bankName: "",
};

export function SalePaymentsTable({
  saleId,
  payments,
  currency,
  canManage,
}: {
  saleId: string;
  payments: SalePaymentRow[];
  currency: string;
  canManage: boolean;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [dialogMode, setDialogMode] = useState<"add" | "edit" | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<PaymentForm>(EMPTY_FORM);
  const [paying, setPaying] = useState<SalePaymentRow | null>(null);
  const [reference, setReference] = useState("");

  function openAdd() {
    setForm({ ...EMPTY_FORM, dueDate: new Date().toISOString().slice(0, 10) });
    setDialogMode("add");
  }

  function openEdit(payment: SalePaymentRow) {
    setForm({
      label: payment.label ?? "",
      dueDate: payment.dueDate.slice(0, 10),
      amount: payment.amount.toString(),
      method: payment.method,
      chequeNumber: payment.chequeNumber ?? "",
      bankName: payment.bankName ?? "",
    });
    setEditingId(payment.id);
    setDialogMode("edit");
  }

  async function submitDialog() {
    setBusy(true);
    const payload = {
      label: form.label,
      dueDate: form.dueDate,
      amount: form.amount,
      method: form.method as (typeof PAYMENT_METHODS)[number],
      chequeNumber: form.chequeNumber,
      bankName: form.bankName,
    };
    const result =
      dialogMode === "add"
        ? await addSalePayment({ saleId, ...payload })
        : await updateSalePayment({ id: editingId!, ...payload });
    setBusy(false);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    setDialogMode(null);
    toast.success(dialogMode === "add" ? "Payment added." : "Payment updated.");
    router.refresh();
  }

  async function confirmPaid() {
    if (!paying) return;
    setBusy(true);
    const result = await recordSalePayment({ id: paying.id, reference });
    setBusy(false);
    setPaying(null);
    setReference("");
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    toast.success("Payment recorded.");
    router.refresh();
  }

  async function handleBounce(payment: SalePaymentRow) {
    const result = await bounceSalePayment({ id: payment.id, notes: "" });
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    toast.success("Marked as bounced.");
    router.refresh();
  }

  async function handleDelete(payment: SalePaymentRow) {
    const result = await deleteSalePayment({ id: payment.id });
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    toast.success("Payment removed.");
    router.refresh();
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="flex items-center gap-2 text-base font-semibold">
          <Banknote className="size-4 text-amber-400" />
          Payment plan ({payments.length})
        </h2>
        {canManage && (
          <Button size="sm" variant="outline" onClick={openAdd}>
            <Plus className="size-4" />
            Add payment
          </Button>
        )}
      </div>

      {payments.length === 0 ? (
        <EmptyState
          icon={Banknote}
          title="No payment plan yet"
          description="Add the booking deposit, down payment, and installments."
          className="py-10"
        />
      ) : (
        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-10">#</TableHead>
                <TableHead>Label</TableHead>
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
                  <TableCell className="font-medium">
                    {payment.label ?? "—"}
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
                      {payment.status !== "CANCELLED" && (
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="size-8"
                            >
                              <MoreHorizontal className="size-4" />
                              <span className="sr-only">Payment actions</span>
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
                                Edit
                              </DropdownMenuItem>
                            )}
                            {(payment.status === "PENDING" ||
                              payment.status === "PAID") && (
                              <DropdownMenuItem
                                onSelect={() => handleBounce(payment)}
                              >
                                Mark bounced
                              </DropdownMenuItem>
                            )}
                            {payment.status !== "PAID" && (
                              <DropdownMenuItem
                                variant="destructive"
                                onSelect={() => handleDelete(payment)}
                              >
                                <Trash2 className="size-4" />
                                Delete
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
      )}

      {/* Add / edit dialog */}
      <Dialog
        open={dialogMode !== null}
        onOpenChange={(open) => !open && setDialogMode(null)}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              {dialogMode === "add" ? "Add payment" : "Edit payment"}
            </DialogTitle>
            <DialogDescription>
              Part of the sale&apos;s payment plan.
            </DialogDescription>
          </DialogHeader>
          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2 space-y-2">
              <Label htmlFor="sp-label">Label</Label>
              <Input
                id="sp-label"
                value={form.label}
                onChange={(e) =>
                  setForm((f) => ({ ...f, label: e.target.value }))
                }
                placeholder="Booking deposit, Down payment…"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="sp-due">Due date</Label>
              <Input
                id="sp-due"
                type="date"
                value={form.dueDate}
                onChange={(e) =>
                  setForm((f) => ({ ...f, dueDate: e.target.value }))
                }
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="sp-amount">Amount</Label>
              <Input
                id="sp-amount"
                type="number"
                min={0}
                value={form.amount}
                onChange={(e) =>
                  setForm((f) => ({ ...f, amount: e.target.value }))
                }
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="sp-method">Method</Label>
              <Select
                value={form.method}
                onValueChange={(v) => setForm((f) => ({ ...f, method: v }))}
              >
                <SelectTrigger id="sp-method">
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
              <Label htmlFor="sp-cheque">Cheque number</Label>
              <Input
                id="sp-cheque"
                value={form.chequeNumber}
                onChange={(e) =>
                  setForm((f) => ({ ...f, chequeNumber: e.target.value }))
                }
              />
            </div>
            <div className="col-span-2 space-y-2">
              <Label htmlFor="sp-bank">Bank</Label>
              <Input
                id="sp-bank"
                value={form.bankName}
                onChange={(e) =>
                  setForm((f) => ({ ...f, bankName: e.target.value }))
                }
              />
            </div>
          </div>
          <DialogFooter>
            <Button onClick={submitDialog} disabled={busy}>
              {busy
                ? "Saving…"
                : dialogMode === "add"
                  ? "Add payment"
                  : "Save payment"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Mark-paid dialog */}
      <Dialog
        open={Boolean(paying)}
        onOpenChange={(open) => !open && setPaying(null)}
      >
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>
              Mark {paying?.label ?? `payment #${paying?.sequence}`} paid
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
    </div>
  );
}
