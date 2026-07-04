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
import { createSale, updateSale } from "@/modules/sales/actions";
import {
  updateSaleSchema,
  type UpdateSaleInput,
  type UpdateSaleOutput,
} from "@/modules/sales/schemas";
import type {
  AgentOption,
  BuyerOption,
  LeadOption,
  SaleDetailDto,
  SaleUnitOption,
} from "@/modules/sales/types";

const NONE = "none";

export function SaleDialog({
  sale,
  units,
  buyers,
  agents,
  leads,
  trigger,
}: {
  sale?: SaleDetailDto;
  units: SaleUnitOption[];
  buyers: BuyerOption[];
  agents: AgentOption[];
  leads: LeadOption[];
  trigger: React.ReactNode;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const isEdit = Boolean(sale);

  const form = useForm<UpdateSaleInput, unknown, UpdateSaleOutput>({
    resolver: zodResolver(updateSaleSchema),
    defaultValues: {
      id: sale?.id ?? "new",
      unitId: sale?.unitId ?? "",
      buyerId: sale?.buyerId ?? "",
      leadId: sale?.leadId ?? "",
      agentId: sale?.agentId ?? "",
      offerPrice: sale?.offerPrice.toString() ?? "",
      commissionRate: sale?.commissionRate?.toString() ?? "",
      notes: sale?.notes ?? "",
    },
  });

  async function onSubmit() {
    const values = form.getValues();
    setSaving(true);
    const result = isEdit ? await updateSale(values) : await createSale(values);
    setSaving(false);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    toast.success(isEdit ? "Sale updated." : "Offer created.");
    setOpen(false);
    if (!isEdit) {
      form.reset();
      router.push(`/sales/${result.data.id}`);
    }
    router.refresh();
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="max-h-[90svh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>
            {isEdit ? `Edit ${sale?.saleNumber}` : "New offer"}
          </DialogTitle>
          <DialogDescription>
            {isEdit
              ? "Update the offer details."
              : "Starts the sales lifecycle at the offer stage."}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
          <FieldGroup>
            <Controller
              control={form.control}
              name="unitId"
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor="sale-unit">Unit</FieldLabel>
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger
                      id="sale-unit"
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
              name="buyerId"
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor="sale-buyer">Buyer</FieldLabel>
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger
                      id="sale-buyer"
                      aria-invalid={fieldState.invalid}
                    >
                      <SelectValue placeholder="Select the buyer contact" />
                    </SelectTrigger>
                    <SelectContent>
                      {buyers.map((buyer) => (
                        <SelectItem key={buyer.id} value={buyer.id}>
                          {buyer.name}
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
                name="offerPrice"
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor="sale-offer">Offer price</FieldLabel>
                    <Input
                      {...field}
                      id="sale-offer"
                      type="number"
                      min={0}
                      placeholder="1800000"
                      aria-invalid={fieldState.invalid}
                    />
                    <FieldError errors={[fieldState.error]} />
                  </Field>
                )}
              />
              <Controller
                control={form.control}
                name="commissionRate"
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor="sale-rate">
                      Commission rate %
                    </FieldLabel>
                    <Input
                      {...field}
                      value={field.value ?? ""}
                      id="sale-rate"
                      type="number"
                      min={0}
                      max={100}
                      step="0.1"
                      placeholder="2"
                      aria-invalid={fieldState.invalid}
                    />
                    <FieldDescription>
                      Finalized when the sale is agreed.
                    </FieldDescription>
                    <FieldError errors={[fieldState.error]} />
                  </Field>
                )}
              />
              <Controller
                control={form.control}
                name="agentId"
                render={({ field }) => (
                  <Field>
                    <FieldLabel htmlFor="sale-agent">Selling agent</FieldLabel>
                    <Select
                      value={field.value ? field.value : NONE}
                      onValueChange={(v) =>
                        field.onChange(v === NONE ? "" : v)
                      }
                    >
                      <SelectTrigger id="sale-agent">
                        <SelectValue placeholder="No agent" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value={NONE}>No agent</SelectItem>
                        {agents.map((agent) => (
                          <SelectItem key={agent.id} value={agent.id}>
                            {agent.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </Field>
                )}
              />
              <Controller
                control={form.control}
                name="leadId"
                render={({ field }) => (
                  <Field>
                    <FieldLabel htmlFor="sale-lead">Source lead</FieldLabel>
                    <Select
                      value={field.value ? field.value : NONE}
                      onValueChange={(v) =>
                        field.onChange(v === NONE ? "" : v)
                      }
                    >
                      <SelectTrigger id="sale-lead">
                        <SelectValue placeholder="No lead" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value={NONE}>No lead</SelectItem>
                        {leads.map((lead) => (
                          <SelectItem key={lead.id} value={lead.id}>
                            {lead.title}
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
                  <FieldLabel htmlFor="sale-notes">Notes</FieldLabel>
                  <Textarea
                    {...field}
                    value={field.value ?? ""}
                    id="sale-notes"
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
              {saving ? "Saving…" : isEdit ? "Save changes" : "Create offer"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
