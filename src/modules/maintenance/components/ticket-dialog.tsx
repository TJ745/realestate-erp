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
import { createTicket, updateTicket } from "@/modules/maintenance/actions";
import {
  SERVICE_CATEGORIES,
  TICKET_PRIORITIES,
  updateTicketSchema,
  type UpdateTicketInput,
  type UpdateTicketOutput,
} from "@/modules/maintenance/schemas";
import type {
  BuildingOption,
  TenantPickerOption,
  TicketDetailDto,
  UnitPickerOption,
} from "@/modules/maintenance/types";

const NONE = "none";

function enumLabel(value: string): string {
  return value
    .split("_")
    .map((part) => part.charAt(0) + part.slice(1).toLowerCase())
    .join(" ");
}

export function TicketDialog({
  ticket,
  buildings,
  units,
  tenants,
  trigger,
}: {
  ticket?: TicketDetailDto;
  buildings: BuildingOption[];
  units: UnitPickerOption[];
  tenants: TenantPickerOption[];
  trigger: React.ReactNode;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const isEdit = Boolean(ticket);

  const form = useForm<UpdateTicketInput, unknown, UpdateTicketOutput>({
    resolver: zodResolver(updateTicketSchema),
    defaultValues: {
      id: ticket?.id ?? "new",
      title: ticket?.title ?? "",
      description: ticket?.description ?? "",
      category: ticket?.category ?? "GENERAL",
      priority: ticket?.priority ?? "MEDIUM",
      buildingId: ticket?.buildingId ?? "",
      unitId: ticket?.unitId ?? "",
      tenantContactId: ticket?.tenantContactId ?? "",
      scheduledAt: ticket?.scheduledAt?.slice(0, 10) ?? "",
    },
  });

  const selectedBuildingId = form.watch("buildingId");
  const visibleUnits = selectedBuildingId
    ? units.filter((u) => u.buildingId === selectedBuildingId)
    : units;

  async function onSubmit() {
    const values = form.getValues();
    setSaving(true);
    const result = isEdit
      ? await updateTicket(values)
      : await createTicket(values);
    setSaving(false);
    if (!result.ok) {
      toast.error(result.fieldErrors?.buildingId?.[0] ?? result.error);
      return;
    }
    toast.success(isEdit ? "Ticket updated." : "Request created.");
    setOpen(false);
    if (!isEdit) {
      form.reset();
      router.push(`/maintenance/${result.data.id}`);
    }
    router.refresh();
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="max-h-[90svh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>
            {isEdit ? `Edit ${ticket?.ticketNumber}` : "New maintenance request"}
          </DialogTitle>
          <DialogDescription>
            {isEdit
              ? "Update the request details."
              : "Log a request — it starts in the approval queue."}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
          <FieldGroup>
            <Controller
              control={form.control}
              name="title"
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor="t-title">Title</FieldLabel>
                  <Input
                    {...field}
                    id="t-title"
                    placeholder="AC not cooling in master bedroom"
                    aria-invalid={fieldState.invalid}
                  />
                  <FieldError errors={[fieldState.error]} />
                </Field>
              )}
            />
            <Controller
              control={form.control}
              name="description"
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor="t-description">Description</FieldLabel>
                  <Textarea
                    {...field}
                    value={field.value ?? ""}
                    id="t-description"
                    rows={3}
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
                    <FieldLabel htmlFor="t-category">Category</FieldLabel>
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger id="t-category">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {SERVICE_CATEGORIES.map((category) => (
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
                name="priority"
                render={({ field }) => (
                  <Field>
                    <FieldLabel htmlFor="t-priority">Priority</FieldLabel>
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger id="t-priority">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {TICKET_PRIORITIES.map((priority) => (
                          <SelectItem key={priority} value={priority}>
                            {enumLabel(priority)}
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
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor="t-building">Building</FieldLabel>
                    <Select
                      value={field.value ? field.value : NONE}
                      onValueChange={(v) => {
                        field.onChange(v === NONE ? "" : v);
                        form.setValue("unitId", "");
                      }}
                    >
                      <SelectTrigger
                        id="t-building"
                        aria-invalid={fieldState.invalid}
                      >
                        <SelectValue placeholder="Select building" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value={NONE}>No building</SelectItem>
                        {buildings.map((building) => (
                          <SelectItem key={building.id} value={building.id}>
                            {building.name}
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
                name="unitId"
                render={({ field }) => (
                  <Field>
                    <FieldLabel htmlFor="t-unit">Unit</FieldLabel>
                    <Select
                      value={field.value ? field.value : NONE}
                      onValueChange={(v) => field.onChange(v === NONE ? "" : v)}
                    >
                      <SelectTrigger id="t-unit">
                        <SelectValue placeholder="Common area / none" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value={NONE}>
                          Common area / none
                        </SelectItem>
                        {visibleUnits.map((unit) => (
                          <SelectItem key={unit.id} value={unit.id}>
                            {unit.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </Field>
                )}
              />
              <Controller
                control={form.control}
                name="tenantContactId"
                render={({ field }) => (
                  <Field>
                    <FieldLabel htmlFor="t-tenant">
                      Requested by (tenant)
                    </FieldLabel>
                    <Select
                      value={field.value ? field.value : NONE}
                      onValueChange={(v) => field.onChange(v === NONE ? "" : v)}
                    >
                      <SelectTrigger id="t-tenant">
                        <SelectValue placeholder="Staff request" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value={NONE}>Staff request</SelectItem>
                        {tenants.map((tenant) => (
                          <SelectItem key={tenant.id} value={tenant.id}>
                            {tenant.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </Field>
                )}
              />
              <Controller
                control={form.control}
                name="scheduledAt"
                render={({ field }) => (
                  <Field>
                    <FieldLabel htmlFor="t-scheduled">
                      Preferred date
                    </FieldLabel>
                    <Input
                      {...field}
                      value={field.value ?? ""}
                      id="t-scheduled"
                      type="date"
                    />
                  </Field>
                )}
              />
            </div>
          </FieldGroup>
          <DialogFooter className="mt-6">
            <Button type="submit" disabled={saving}>
              {saving
                ? "Saving…"
                : isEdit
                  ? "Save changes"
                  : "Create request"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
