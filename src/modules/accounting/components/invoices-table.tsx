"use client";

import {
  Banknote,
  MoreHorizontal,
  Pencil,
  Send,
  Trash2,
  XCircle,
} from "lucide-react";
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
  cancelInvoice,
  deleteInvoice,
  payInvoice,
  sendInvoice,
} from "@/modules/accounting/invoice-actions";
import { InvoiceDialog } from "@/modules/accounting/components/invoice-dialog";
import { PAYMENT_METHODS } from "@/modules/leasing/schemas";
import type {
  ContactBillOption,
  InvoiceRow,
} from "@/modules/accounting/types";

const STATUS_STYLES: Record<string, string> = {
  DRAFT: "",
  SENT: "border-sky-400/40 text-sky-400",
  PAID: "border-emerald-400/40 text-emerald-400",
  CANCELLED: "text-muted-foreground",
};

function enumLabel(value: string): string {
  return value
    .split("_")
    .map((part) => part.charAt(0) + part.slice(1).toLowerCase())
    .join(" ");
}

export function InvoicesTable({
  invoices,
  contacts,
  currency,
  canUpdate,
  canDelete,
}: {
  invoices: InvoiceRow[];
  contacts: ContactBillOption[];
  currency: string;
  canUpdate: boolean;
  canDelete: boolean;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [paying, setPaying] = useState<InvoiceRow | null>(null);
  const [payMethod, setPayMethod] = useState("BANK_TRANSFER");
  const [payReference, setPayReference] = useState("");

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
    toast.success(successMessage);
    router.refresh();
  }

  async function confirmPay() {
    if (!paying) return;
    await run(
      () =>
        payInvoice({
          id: paying.id,
          method: payMethod as (typeof PAYMENT_METHODS)[number],
          reference: payReference,
        }),
      "Invoice paid — it now appears in income.",
    );
    setPaying(null);
    setPayReference("");
  }

  return (
    <>
      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Invoice</TableHead>
              <TableHead>Billed to</TableHead>
              <TableHead>Issued</TableHead>
              <TableHead>Due</TableHead>
              <TableHead className="text-right">Total</TableHead>
              <TableHead>Status</TableHead>
              {(canUpdate || canDelete) && <TableHead className="w-12" />}
            </TableRow>
          </TableHeader>
          <TableBody>
            {invoices.map((invoice) => (
              <TableRow key={invoice.id}>
                <TableCell>
                  <span className="font-medium">{invoice.invoiceNumber}</span>
                  {invoice.title && (
                    <p className="text-xs text-muted-foreground">
                      {invoice.title}
                    </p>
                  )}
                </TableCell>
                <TableCell>{invoice.contactName}</TableCell>
                <TableCell className="text-muted-foreground">
                  {formatDate(invoice.issueDate)}
                </TableCell>
                <TableCell
                  className={cn(
                    "whitespace-nowrap",
                    invoice.isOverdue && "font-medium text-red-400",
                  )}
                >
                  {formatDate(invoice.dueDate)}
                  {invoice.isOverdue && " · overdue"}
                </TableCell>
                <TableCell className="text-right font-medium">
                  {formatMoney(invoice.total, currency, {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}
                </TableCell>
                <TableCell>
                  <Badge
                    variant="outline"
                    className={STATUS_STYLES[invoice.status]}
                  >
                    {enumLabel(invoice.status)}
                    {invoice.paidAt && ` ${formatDate(invoice.paidAt)}`}
                  </Badge>
                </TableCell>
                {(canUpdate || canDelete) && (
                  <TableCell>
                    {invoice.status !== "CANCELLED" &&
                      invoice.status !== "PAID" && (
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="size-8"
                            >
                              <MoreHorizontal className="size-4" />
                              <span className="sr-only">Invoice actions</span>
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            {invoice.status === "DRAFT" && canUpdate && (
                              <>
                                <DropdownMenuItem
                                  disabled={busy}
                                  onSelect={() =>
                                    run(
                                      () => sendInvoice({ id: invoice.id }),
                                      "Invoice marked as sent.",
                                    )
                                  }
                                >
                                  <Send className="size-4" />
                                  Mark sent
                                </DropdownMenuItem>
                                <InvoiceDialog
                                  invoice={invoice}
                                  contacts={contacts}
                                  currency={currency}
                                  trigger={
                                    <DropdownMenuItem
                                      onSelect={(e) => e.preventDefault()}
                                    >
                                      <Pencil className="size-4" />
                                      Edit
                                    </DropdownMenuItem>
                                  }
                                />
                              </>
                            )}
                            {canUpdate && (
                              <DropdownMenuItem
                                onSelect={() => setPaying(invoice)}
                              >
                                <Banknote className="size-4" />
                                Mark paid
                              </DropdownMenuItem>
                            )}
                            {canUpdate && (
                              <DropdownMenuItem
                                disabled={busy}
                                onSelect={() =>
                                  run(
                                    () => cancelInvoice({ id: invoice.id }),
                                    "Invoice cancelled.",
                                  )
                                }
                              >
                                <XCircle className="size-4" />
                                Cancel
                              </DropdownMenuItem>
                            )}
                            {invoice.status === "DRAFT" && canDelete && (
                              <DropdownMenuItem
                                variant="destructive"
                                disabled={busy}
                                onSelect={() =>
                                  run(
                                    () => deleteInvoice({ id: invoice.id }),
                                    "Draft deleted.",
                                  )
                                }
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

      <Dialog
        open={Boolean(paying)}
        onOpenChange={(open) => !open && setPaying(null)}
      >
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Mark {paying?.invoiceNumber} paid</DialogTitle>
            <DialogDescription>
              {paying &&
                formatMoney(paying.total, currency, {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}{" "}
              — how was it paid?
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="inv-pay-method">Method</Label>
              <Select value={payMethod} onValueChange={setPayMethod}>
                <SelectTrigger id="inv-pay-method">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {PAYMENT_METHODS.map((method) => (
                    <SelectItem key={method} value={method}>
                      {enumLabel(method)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="inv-pay-ref">Reference</Label>
              <Input
                id="inv-pay-ref"
                value={payReference}
                onChange={(e) => setPayReference(e.target.value)}
                placeholder="Receipt / transfer reference"
              />
            </div>
          </div>
          <DialogFooter>
            <Button onClick={confirmPay} disabled={busy}>
              {busy ? "Saving…" : "Confirm payment"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
