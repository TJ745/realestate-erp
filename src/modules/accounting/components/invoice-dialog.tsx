"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Plus, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Controller, useFieldArray, useForm } from "react-hook-form";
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
import { formatMoney } from "@/lib/format";
import {
  createInvoice,
  updateInvoice,
} from "@/modules/accounting/invoice-actions";
import {
  updateInvoiceSchema,
  type UpdateInvoiceInput,
  type UpdateInvoiceOutput,
} from "@/modules/accounting/schemas";
import type {
  ContactBillOption,
  InvoiceRow,
} from "@/modules/accounting/types";

// formatMoney defaults to whole-currency-unit display, which suits the flat
// rent/sale figures elsewhere in the app — but invoice line items are often
// fractional (e.g. hourly billing), so amounts here need real cents.
const MONEY_PRECISE: Intl.NumberFormatOptions = {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
};

export function InvoiceDialog({
  invoice,
  contacts,
  currency,
  trigger,
}: {
  invoice?: InvoiceRow;
  contacts: ContactBillOption[];
  currency: string;
  trigger: React.ReactNode;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const isEdit = Boolean(invoice);

  const form = useForm<UpdateInvoiceInput, unknown, UpdateInvoiceOutput>({
    resolver: zodResolver(updateInvoiceSchema),
    defaultValues: {
      id: invoice?.id ?? "new",
      contactId: invoice?.contactId ?? "",
      title: invoice?.title ?? "",
      lineItems: invoice?.lineItems ?? [
        { description: "", quantity: 1, unitPrice: 0 },
      ],
      taxRate: invoice?.taxRate?.toString() ?? "",
      issueDate:
        invoice?.issueDate.slice(0, 10) ??
        new Date().toISOString().slice(0, 10),
      dueDate: invoice?.dueDate.slice(0, 10) ?? "",
      notes: invoice?.notes ?? "",
    },
  });
  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "lineItems",
  });

  const watchedItems = form.watch("lineItems");
  const watchedTax = form.watch("taxRate");
  const subtotal = (watchedItems ?? []).reduce(
    (sum, item) => sum + (Number(item.quantity) || 0) * (Number(item.unitPrice) || 0),
    0,
  );
  const taxAmount = watchedTax ? (subtotal * Number(watchedTax)) / 100 : 0;
  const total = subtotal + taxAmount;

  async function onSubmit() {
    const values = form.getValues();
    setSaving(true);
    const result = isEdit
      ? await updateInvoice(values)
      : await createInvoice(values);
    setSaving(false);
    if (!result.ok) {
      toast.error(result.fieldErrors?.lineItems?.[0] ?? result.error);
      return;
    }
    toast.success(isEdit ? "Invoice updated." : "Draft invoice created.");
    setOpen(false);
    if (!isEdit) form.reset();
    router.refresh();
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="max-h-[90svh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>
            {isEdit ? `Edit ${invoice?.invoiceNumber}` : "New invoice"}
          </DialogTitle>
          <DialogDescription>
            Drafts don&apos;t count as income until marked paid.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
          <FieldGroup>
            <div className="grid grid-cols-2 gap-4">
              <Controller
                control={form.control}
                name="contactId"
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor="i-contact">Bill to</FieldLabel>
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger
                        id="i-contact"
                        aria-invalid={fieldState.invalid}
                      >
                        <SelectValue placeholder="Select a contact" />
                      </SelectTrigger>
                      <SelectContent>
                        {contacts.map((contact) => (
                          <SelectItem key={contact.id} value={contact.id}>
                            {contact.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FieldError errors={[fieldState.error]} />
                  </Field>
                )}
              />
              <Controller
                control={form.control}
                name="title"
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor="i-title">Title</FieldLabel>
                    <Input
                      {...field}
                      value={field.value ?? ""}
                      id="i-title"
                      placeholder="Service charges Q3"
                      aria-invalid={fieldState.invalid}
                    />
                    <FieldError errors={[fieldState.error]} />
                  </Field>
                )}
              />
              <Controller
                control={form.control}
                name="issueDate"
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor="i-issue">Issue date</FieldLabel>
                    <Input
                      {...field}
                      id="i-issue"
                      type="date"
                      aria-invalid={fieldState.invalid}
                    />
                    <FieldError errors={[fieldState.error]} />
                  </Field>
                )}
              />
              <Controller
                control={form.control}
                name="dueDate"
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor="i-due">Due date</FieldLabel>
                    <Input
                      {...field}
                      id="i-due"
                      type="date"
                      aria-invalid={fieldState.invalid}
                    />
                    <FieldError errors={[fieldState.error]} />
                  </Field>
                )}
              />
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium">Line items</span>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    append({ description: "", quantity: 1, unitPrice: 0 })
                  }
                >
                  <Plus className="size-4" />
                  Add line
                </Button>
              </div>
              {fields.map((item, index) => (
                <div key={item.id} className="flex items-start gap-2">
                  <Controller
                    control={form.control}
                    name={`lineItems.${index}.description`}
                    render={({ field, fieldState }) => (
                      <div className="flex-1">
                        <Input
                          {...field}
                          placeholder="Description"
                          aria-invalid={fieldState.invalid}
                        />
                      </div>
                    )}
                  />
                  <Controller
                    control={form.control}
                    name={`lineItems.${index}.quantity`}
                    render={({ field, fieldState }) => (
                      <Input
                        {...field}
                        value={(field.value as number | string | undefined) ?? 1}
                        type="number"
                        min={0}
                        step="any"
                        className="w-20"
                        aria-label="Quantity"
                        aria-invalid={fieldState.invalid}
                      />
                    )}
                  />
                  <Controller
                    control={form.control}
                    name={`lineItems.${index}.unitPrice`}
                    render={({ field, fieldState }) => (
                      <Input
                        {...field}
                        value={(field.value as number | string | undefined) ?? 0}
                        type="number"
                        min={0}
                        step="any"
                        className="w-28"
                        aria-label="Unit price"
                        aria-invalid={fieldState.invalid}
                      />
                    )}
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="size-9"
                    disabled={fields.length === 1}
                    onClick={() => remove(index)}
                  >
                    <Trash2 className="size-4" />
                    <span className="sr-only">Remove line</span>
                  </Button>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-2 items-end gap-4">
              <Controller
                control={form.control}
                name="taxRate"
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor="i-tax">Tax rate %</FieldLabel>
                    <Input
                      {...field}
                      value={field.value ?? ""}
                      id="i-tax"
                      type="number"
                      min={0}
                      max={100}
                      step="0.1"
                      placeholder="5"
                      aria-invalid={fieldState.invalid}
                    />
                    <FieldError errors={[fieldState.error]} />
                  </Field>
                )}
              />
              <div className="space-y-1 text-right text-sm">
                <p className="text-muted-foreground">
                  Subtotal: {formatMoney(subtotal, currency, MONEY_PRECISE)}
                  {taxAmount > 0 &&
                    ` · Tax: ${formatMoney(taxAmount, currency, MONEY_PRECISE)}`}
                </p>
                <p className="text-lg font-semibold">
                  Total: {formatMoney(total, currency, MONEY_PRECISE)}
                </p>
              </div>
            </div>

            <Controller
              control={form.control}
              name="notes"
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor="i-notes">Notes</FieldLabel>
                  <Input
                    {...field}
                    value={field.value ?? ""}
                    id="i-notes"
                    placeholder="Payment terms, bank details…"
                    aria-invalid={fieldState.invalid}
                  />
                  <FieldError errors={[fieldState.error]} />
                </Field>
              )}
            />
          </FieldGroup>
          <DialogFooter className="mt-6">
            <Button type="submit" disabled={saving}>
              {saving ? "Saving…" : isEdit ? "Save draft" : "Create draft"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
