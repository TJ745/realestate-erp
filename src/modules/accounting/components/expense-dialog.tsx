"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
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
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { createExpense, updateExpense } from "@/modules/accounting/actions";
import {
  EXPENSE_CATEGORIES,
  updateExpenseSchema,
  type UpdateExpenseInput,
  type UpdateExpenseOutput,
} from "@/modules/accounting/schemas";
import type {
  ExpenseBuildingOption,
  ExpenseRow,
  ExpenseVendorOption,
} from "@/modules/accounting/types";

const NONE = "none";

function enumLabel(value: string): string {
  return value
    .split("_")
    .map((part) => part.charAt(0) + part.slice(1).toLowerCase())
    .join(" ");
}

export function ExpenseDialog({
  expense,
  vendors,
  buildings,
  trigger,
}: {
  expense?: ExpenseRow;
  vendors: ExpenseVendorOption[];
  buildings: ExpenseBuildingOption[];
  trigger: React.ReactNode;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const isEdit = Boolean(expense);

  const form = useForm<UpdateExpenseInput, unknown, UpdateExpenseOutput>({
    resolver: zodResolver(updateExpenseSchema),
    defaultValues: {
      id: expense?.id ?? "new",
      category: expense?.category ?? "OTHER",
      description: expense?.description ?? "",
      amount: expense?.amount.toString() ?? "",
      expenseDate:
        expense?.expenseDate.slice(0, 10) ??
        new Date().toISOString().slice(0, 10),
      vendorId: expense?.vendorId ?? "",
      buildingId: expense?.buildingId ?? "",
      reference: expense?.reference ?? "",
      notes: expense?.notes ?? "",
    },
  });

  async function onSubmit() {
    const values = form.getValues();
    setSaving(true);
    const result = isEdit
      ? await updateExpense(values)
      : await createExpense(values);
    setSaving(false);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    toast.success(
      isEdit ? "Expense updated." : "Expense logged — awaiting approval.",
    );
    setOpen(false);
    if (!isEdit) form.reset();
    router.refresh();
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{isEdit ? "Edit expense" : "New expense"}</DialogTitle>
          <DialogDescription>
            Expenses start pending and count against P&amp;L once paid.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
          <FieldGroup>
            <Controller
              control={form.control}
              name="description"
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor="e-description">Description</FieldLabel>
                  <Input
                    {...field}
                    id="e-description"
                    placeholder="DEWA bill — Marina Tower 1, June"
                    aria-invalid={fieldState.invalid}
                  />
                  <FieldError errors={[fieldState.error]} />
                </Field>
              )}
            />
            <div className="grid grid-cols-2 gap-4">
              <Controller
                control={form.control}
                name="category"
                render={({ field }) => (
                  <Field>
                    <FieldLabel htmlFor="e-category">Category</FieldLabel>
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger id="e-category">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {EXPENSE_CATEGORIES.map((category) => (
                          <SelectItem key={category} value={category}>
                            {enumLabel(category)}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </Field>
                )}
              />
              <Controller
                control={form.control}
                name="amount"
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor="e-amount">Amount</FieldLabel>
                    <Input
                      {...field}
                      id="e-amount"
                      type="number"
                      min={0}
                      aria-invalid={fieldState.invalid}
                    />
                    <FieldError errors={[fieldState.error]} />
                  </Field>
                )}
              />
              <Controller
                control={form.control}
                name="expenseDate"
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor="e-date">Date</FieldLabel>
                    <Input
                      {...field}
                      id="e-date"
                      type="date"
                      aria-invalid={fieldState.invalid}
                    />
                    <FieldError errors={[fieldState.error]} />
                  </Field>
                )}
              />
              <Controller
                control={form.control}
                name="reference"
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor="e-reference">Reference</FieldLabel>
                    <Input
                      {...field}
                      value={field.value ?? ""}
                      id="e-reference"
                      placeholder="Bill / receipt #"
                      aria-invalid={fieldState.invalid}
                    />
                    <FieldError errors={[fieldState.error]} />
                  </Field>
                )}
              />
              <Controller
                control={form.control}
                name="vendorId"
                render={({ field }) => (
                  <Field>
                    <FieldLabel htmlFor="e-vendor">Vendor</FieldLabel>
                    <Select
                      value={field.value ? field.value : NONE}
                      onValueChange={(v) => field.onChange(v === NONE ? "" : v)}
                    >
                      <SelectTrigger id="e-vendor">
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
                  </Field>
                )}
              />
              <Controller
                control={form.control}
                name="buildingId"
                render={({ field }) => (
                  <Field>
                    <FieldLabel htmlFor="e-building">Building</FieldLabel>
                    <Select
                      value={field.value ? field.value : NONE}
                      onValueChange={(v) => field.onChange(v === NONE ? "" : v)}
                    >
                      <SelectTrigger id="e-building">
                        <SelectValue placeholder="Company-wide" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value={NONE}>Company-wide</SelectItem>
                        {buildings.map((building) => (
                          <SelectItem key={building.id} value={building.id}>
                            {building.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </Field>
                )}
              />
            </div>
            <Controller
              control={form.control}
              name="notes"
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor="e-notes">Notes</FieldLabel>
                  <Textarea
                    {...field}
                    value={field.value ?? ""}
                    id="e-notes"
                    rows={2}
                    aria-invalid={fieldState.invalid}
                  />
                  <FieldError errors={[fieldState.error]} />
                </Field>
              )}
            />
          </FieldGroup>
          <DialogFooter className="mt-6">
            <Button type="submit" disabled={saving}>
              {saving ? "Saving…" : isEdit ? "Save changes" : "Log expense"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
