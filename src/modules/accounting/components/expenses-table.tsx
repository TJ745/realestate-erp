"use client";

import { Banknote, Check, MoreHorizontal, Pencil, Trash2, X } from "lucide-react";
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
import { formatDate, formatMoney } from "@/lib/format";
import {
  approveExpense,
  deleteExpense,
  payExpense,
  rejectExpense,
} from "@/modules/accounting/actions";
import { ExpenseDialog } from "@/modules/accounting/components/expense-dialog";
import { PAYMENT_METHODS } from "@/modules/leasing/schemas";
import type {
  ExpenseBuildingOption,
  ExpenseRow,
  ExpenseVendorOption,
} from "@/modules/accounting/types";

const STATUS_STYLES: Record<string, string> = {
  PENDING: "border-amber-400/40 text-amber-400",
  APPROVED: "border-sky-400/40 text-sky-400",
  PAID: "border-emerald-400/40 text-emerald-400",
  REJECTED: "text-muted-foreground",
};

function enumLabel(value: string): string {
  return value
    .split("_")
    .map((part) => part.charAt(0) + part.slice(1).toLowerCase())
    .join(" ");
}

export function ExpensesTable({
  expenses,
  vendors,
  buildings,
  currency,
  canUpdate,
  canApprove,
  canDelete,
}: {
  expenses: ExpenseRow[];
  vendors: ExpenseVendorOption[];
  buildings: ExpenseBuildingOption[];
  currency: string;
  canUpdate: boolean;
  canApprove: boolean;
  canDelete: boolean;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [paying, setPaying] = useState<ExpenseRow | null>(null);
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
        payExpense({
          id: paying.id,
          method: payMethod as (typeof PAYMENT_METHODS)[number],
          reference: payReference,
        }),
      "Expense paid.",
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
              <TableHead>Date</TableHead>
              <TableHead>Description</TableHead>
              <TableHead>Category</TableHead>
              <TableHead>Vendor / Building</TableHead>
              <TableHead className="text-right">Amount</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="w-12" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {expenses.map((expense) => (
              <TableRow key={`${expense.derived}-${expense.id}`}>
                <TableCell className="whitespace-nowrap text-muted-foreground">
                  {formatDate(expense.expenseDate)}
                </TableCell>
                <TableCell>
                  <span className="font-medium">{expense.description}</span>
                  {expense.reference && (
                    <p className="font-mono text-xs text-muted-foreground">
                      {expense.reference}
                    </p>
                  )}
                </TableCell>
                <TableCell>
                  {enumLabel(expense.category)}
                  {expense.derived && (
                    <p className="text-xs text-muted-foreground">
                      from ticket
                    </p>
                  )}
                </TableCell>
                <TableCell className="text-muted-foreground">
                  {[expense.vendorName, expense.buildingName]
                    .filter(Boolean)
                    .join(" · ") || "—"}
                </TableCell>
                <TableCell className="text-right font-medium">
                  {formatMoney(expense.amount, currency)}
                </TableCell>
                <TableCell>
                  <Badge
                    variant="outline"
                    className={STATUS_STYLES[expense.status]}
                  >
                    {enumLabel(expense.status)}
                  </Badge>
                </TableCell>
                <TableCell>
                  {!expense.derived &&
                    expense.status !== "PAID" &&
                    (canUpdate || canApprove || canDelete) && (
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="size-8"
                          >
                            <MoreHorizontal className="size-4" />
                            <span className="sr-only">Expense actions</span>
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          {expense.status === "PENDING" && canApprove && (
                            <>
                              <DropdownMenuItem
                                disabled={busy}
                                onSelect={() =>
                                  run(
                                    () => approveExpense({ id: expense.id }),
                                    "Expense approved.",
                                  )
                                }
                              >
                                <Check className="size-4" />
                                Approve
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                disabled={busy}
                                onSelect={() =>
                                  run(
                                    () =>
                                      rejectExpense({
                                        id: expense.id,
                                        reason: "",
                                      }),
                                    "Expense rejected.",
                                  )
                                }
                              >
                                <X className="size-4" />
                                Reject
                              </DropdownMenuItem>
                            </>
                          )}
                          {expense.status === "APPROVED" && canUpdate && (
                            <DropdownMenuItem
                              onSelect={() => setPaying(expense)}
                            >
                              <Banknote className="size-4" />
                              Mark paid
                            </DropdownMenuItem>
                          )}
                          {expense.status === "PENDING" && canUpdate && (
                            <ExpenseDialog
                              expense={expense}
                              vendors={vendors}
                              buildings={buildings}
                              trigger={
                                <DropdownMenuItem
                                  onSelect={(e) => e.preventDefault()}
                                >
                                  <Pencil className="size-4" />
                                  Edit
                                </DropdownMenuItem>
                              }
                            />
                          )}
                          {canDelete && (
                            <DropdownMenuItem
                              variant="destructive"
                              disabled={busy}
                              onSelect={() =>
                                run(
                                  () => deleteExpense({ id: expense.id }),
                                  "Expense deleted.",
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
            <DialogTitle>Pay expense</DialogTitle>
            <DialogDescription>
              {paying?.description} —{" "}
              {paying && formatMoney(paying.amount, currency)}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="pay-method">Method</Label>
              <Select value={payMethod} onValueChange={setPayMethod}>
                <SelectTrigger id="pay-method">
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
              <Label htmlFor="pay-ref">Reference</Label>
              <Input
                id="pay-ref"
                value={payReference}
                onChange={(e) => setPayReference(e.target.value)}
                placeholder="Transfer / cheque reference"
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
