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
  FieldDescription,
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
import { createLease, updateLease } from "@/modules/leasing/actions";
import {
  PAYMENT_FREQUENCIES,
  updateLeaseSchema,
  type UpdateLeaseInput,
  type UpdateLeaseOutput,
} from "@/modules/leasing/schemas";
import type {
  LeaseDetailDto,
  TenantOption,
  UnitOption,
} from "@/modules/leasing/types";

const FREQUENCY_LABELS: Record<(typeof PAYMENT_FREQUENCIES)[number], string> = {
  MONTHLY: "Monthly (12/yr)",
  QUARTERLY: "Quarterly (4/yr)",
  SEMI_ANNUAL: "Semi-annual (2/yr)",
  ANNUAL: "Annual (1/yr)",
};

export function LeaseDialog({
  lease,
  units,
  tenants,
  trigger,
}: {
  lease?: LeaseDetailDto;
  units: UnitOption[];
  tenants: TenantOption[];
  trigger: React.ReactNode;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const isEdit = Boolean(lease);

  const form = useForm<UpdateLeaseInput, unknown, UpdateLeaseOutput>({
    resolver: zodResolver(updateLeaseSchema),
    defaultValues: {
      id: lease?.id ?? "new",
      unitId: lease?.unitId ?? "",
      tenantId: lease?.tenantId ?? "",
      startDate: lease?.startDate.slice(0, 10) ?? "",
      endDate: lease?.endDate.slice(0, 10) ?? "",
      rentAmount: lease?.rentAmount.toString() ?? "",
      paymentFrequency: lease?.paymentFrequency ?? "QUARTERLY",
      securityDeposit: lease?.securityDeposit?.toString() ?? "",
      commissionAmount: lease?.commissionAmount?.toString() ?? "",
      noticePeriodDays: lease?.noticePeriodDays ?? 90,
      notes: lease?.notes ?? "",
    },
  });

  async function onSubmit() {
    const values = form.getValues();
    setSaving(true);
    const result = isEdit
      ? await updateLease(values)
      : await createLease(values);
    setSaving(false);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    toast.success(
      isEdit ? "Lease updated — schedule regenerated." : "Draft lease created.",
    );
    setOpen(false);
    if (!isEdit) {
      form.reset();
      router.push(`/leases/${result.data.id}`);
    }
    router.refresh();
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="max-h-[90svh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>
            {isEdit ? `Edit ${lease?.leaseNumber}` : "New lease"}
          </DialogTitle>
          <DialogDescription>
            {isEdit
              ? "Editing a draft regenerates its rent schedule."
              : "Creates a draft — activate it to occupy the unit."}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
          <FieldGroup>
            <Controller
              control={form.control}
              name="unitId"
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor="lease-unit">Unit</FieldLabel>
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger
                      id="lease-unit"
                      aria-invalid={fieldState.invalid}
                    >
                      <SelectValue placeholder="Select a unit" />
                    </SelectTrigger>
                    <SelectContent>
                      {units.map((unit) => (
                        <SelectItem key={unit.id} value={unit.id}>
                          {unit.label}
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
              name="tenantId"
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor="lease-tenant">Tenant</FieldLabel>
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger
                      id="lease-tenant"
                      aria-invalid={fieldState.invalid}
                    >
                      <SelectValue placeholder="Select a tenant contact" />
                    </SelectTrigger>
                    <SelectContent>
                      {tenants.map((tenant) => (
                        <SelectItem key={tenant.id} value={tenant.id}>
                          {tenant.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FieldError errors={[fieldState.error]} />
                </Field>
              )}
            />
            <div className="grid grid-cols-2 gap-4">
              <Controller
                control={form.control}
                name="startDate"
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor="lease-start">Start date</FieldLabel>
                    <Input
                      {...field}
                      id="lease-start"
                      type="date"
                      aria-invalid={fieldState.invalid}
                    />
                    <FieldError errors={[fieldState.error]} />
                  </Field>
                )}
              />
              <Controller
                control={form.control}
                name="endDate"
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor="lease-end">End date</FieldLabel>
                    <Input
                      {...field}
                      id="lease-end"
                      type="date"
                      aria-invalid={fieldState.invalid}
                    />
                    <FieldError errors={[fieldState.error]} />
                  </Field>
                )}
              />
              <Controller
                control={form.control}
                name="rentAmount"
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor="lease-rent">
                      Rent (full term)
                    </FieldLabel>
                    <Input
                      {...field}
                      id="lease-rent"
                      type="number"
                      min={0}
                      placeholder="95000"
                      aria-invalid={fieldState.invalid}
                    />
                    <FieldError errors={[fieldState.error]} />
                  </Field>
                )}
              />
              <Controller
                control={form.control}
                name="paymentFrequency"
                render={({ field }) => (
                  <Field>
                    <FieldLabel htmlFor="lease-frequency">Payments</FieldLabel>
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger id="lease-frequency">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {PAYMENT_FREQUENCIES.map((frequency) => (
                          <SelectItem key={frequency} value={frequency}>
                            {FREQUENCY_LABELS[frequency]}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FieldDescription>
                      Splits the rent into equal installments.
                    </FieldDescription>
                  </Field>
                )}
              />
              <Controller
                control={form.control}
                name="securityDeposit"
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor="lease-deposit">
                      Security deposit
                    </FieldLabel>
                    <Input
                      {...field}
                      value={field.value ?? ""}
                      id="lease-deposit"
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
                name="commissionAmount"
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor="lease-commission">
                      Commission
                    </FieldLabel>
                    <Input
                      {...field}
                      value={field.value ?? ""}
                      id="lease-commission"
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
                name="noticePeriodDays"
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor="lease-notice">
                      Notice period (days)
                    </FieldLabel>
                    <Input
                      {...field}
                      value={(field.value as number | string | undefined) ?? 90}
                      id="lease-notice"
                      type="number"
                      min={0}
                      max={365}
                      aria-invalid={fieldState.invalid}
                    />
                    <FieldError errors={[fieldState.error]} />
                  </Field>
                )}
              />
            </div>
            <Controller
              control={form.control}
              name="notes"
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor="lease-notes">Notes</FieldLabel>
                  <Textarea
                    {...field}
                    value={field.value ?? ""}
                    id="lease-notes"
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
              {saving
                ? "Saving…"
                : isEdit
                  ? "Save & regenerate schedule"
                  : "Create draft lease"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
