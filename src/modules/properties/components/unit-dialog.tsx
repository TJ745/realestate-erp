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
import { createUnit, updateUnit } from "@/modules/properties/actions";
import {
  FURNISHING_LEVELS,
  LISTING_TYPES,
  UNIT_STATUSES,
  UNIT_TYPES,
  updateUnitSchema,
  type UpdateUnitInput,
  type UpdateUnitOutput,
} from "@/modules/properties/schemas";
import type { FloorDto, UnitRow } from "@/modules/properties/types";

const NONE = "none";

type Option = { id: string; name: string };

function enumLabel(value: string): string {
  return value
    .split("_")
    .map((part) => part.charAt(0) + part.slice(1).toLowerCase())
    .join(" ");
}

export function UnitDialog({
  buildingId,
  unit,
  floors,
  owners,
  agents,
  trigger,
}: {
  buildingId: string;
  unit?: UnitRow;
  floors: FloorDto[];
  owners: Option[];
  agents: Option[];
  trigger: React.ReactNode;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const isEdit = Boolean(unit);

  const form = useForm<UpdateUnitInput, unknown, UpdateUnitOutput>({
    resolver: zodResolver(updateUnitSchema),
    defaultValues: {
      id: unit?.id ?? "new",
      buildingId,
      floorId: unit?.floorId ?? "",
      unitNumber: unit?.unitNumber ?? "",
      type: (unit?.type as UpdateUnitInput["type"]) ?? "APARTMENT",
      bedrooms: unit?.bedrooms ?? 0,
      bathrooms: unit?.bathrooms ?? 0,
      sizeSqm: unit?.sizeSqm?.toString() ?? "",
      furnishing:
        (unit?.furnishing as UpdateUnitInput["furnishing"]) ?? "UNFURNISHED",
      status: unit?.status ?? "AVAILABLE",
      listingType:
        (unit?.listingType as UpdateUnitInput["listingType"]) ?? "NOT_LISTED",
      rentPrice: unit?.rentPrice?.toString() ?? "",
      salePrice: unit?.salePrice?.toString() ?? "",
      amenities: unit?.amenities.join(", ") ?? "",
      description: unit?.description ?? "",
      ownerId: unit?.ownerId ?? "",
      agentId: unit?.agentId ?? "",
    },
  });

  async function onSubmit() {
    const values = form.getValues();
    setSaving(true);
    const result = isEdit ? await updateUnit(values) : await createUnit(values);
    setSaving(false);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    toast.success(isEdit ? "Unit updated." : "Unit created.");
    setOpen(false);
    if (!isEdit) form.reset();
    router.refresh();
  }

  function enumSelect(
    name: "type" | "furnishing" | "status" | "listingType",
    label: string,
    values: readonly string[],
  ) {
    return (
      <Controller
        control={form.control}
        name={name}
        render={({ field }) => (
          <Field>
            <FieldLabel htmlFor={`u-${name}`}>{label}</FieldLabel>
            <Select
              value={field.value as string}
              onValueChange={field.onChange}
            >
              <SelectTrigger id={`u-${name}`}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {values.map((value) => (
                  <SelectItem key={value} value={value}>
                    {enumLabel(value)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
        )}
      />
    );
  }

  function referenceSelect(
    name: "ownerId" | "agentId",
    label: string,
    options: Option[],
    placeholder: string,
  ) {
    return (
      <Controller
        control={form.control}
        name={name}
        render={({ field }) => (
          <Field>
            <FieldLabel htmlFor={`u-${name}`}>{label}</FieldLabel>
            <Select
              value={field.value ? field.value : NONE}
              onValueChange={(v) => field.onChange(v === NONE ? "" : v)}
            >
              <SelectTrigger id={`u-${name}`}>
                <SelectValue placeholder={placeholder} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={NONE}>{placeholder}</SelectItem>
                {options.map((option) => (
                  <SelectItem key={option.id} value={option.id}>
                    {option.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
        )}
      />
    );
  }

  function numberField(
    name: "bedrooms" | "bathrooms",
    label: string,
    max: number,
  ) {
    return (
      <Controller
        control={form.control}
        name={name}
        render={({ field, fieldState }) => (
          <Field data-invalid={fieldState.invalid}>
            <FieldLabel htmlFor={`u-${name}`}>{label}</FieldLabel>
            <Input
              {...field}
              value={(field.value as number | string | undefined) ?? 0}
              id={`u-${name}`}
              type="number"
              min={0}
              max={max}
              aria-invalid={fieldState.invalid}
            />
            <FieldError errors={[fieldState.error]} />
          </Field>
        )}
      />
    );
  }

  function textField(
    name: "unitNumber" | "sizeSqm" | "rentPrice" | "salePrice",
    label: string,
    placeholder?: string,
    type?: string,
  ) {
    return (
      <Controller
        control={form.control}
        name={name}
        render={({ field, fieldState }) => (
          <Field data-invalid={fieldState.invalid}>
            <FieldLabel htmlFor={`u-${name}`}>{label}</FieldLabel>
            <Input
              {...field}
              value={(field.value as string | undefined) ?? ""}
              id={`u-${name}`}
              placeholder={placeholder}
              type={type}
              min={type === "number" ? 0 : undefined}
              aria-invalid={fieldState.invalid}
            />
            <FieldError errors={[fieldState.error]} />
          </Field>
        )}
      />
    );
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="max-h-[90svh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{isEdit ? "Edit unit" : "New unit"}</DialogTitle>
          <DialogDescription>
            {isEdit
              ? `Update unit ${unit?.unitNumber}.`
              : "Add a unit to this building."}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
          <FieldGroup>
            <div className="grid grid-cols-2 gap-4">
              {textField("unitNumber", "Unit number", "1204")}
              <Controller
                control={form.control}
                name="floorId"
                render={({ field }) => (
                  <Field>
                    <FieldLabel htmlFor="u-floor">Floor</FieldLabel>
                    <Select
                      value={field.value ? field.value : NONE}
                      onValueChange={(v) => field.onChange(v === NONE ? "" : v)}
                    >
                      <SelectTrigger id="u-floor">
                        <SelectValue placeholder="No floor" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value={NONE}>No floor</SelectItem>
                        {floors.map((floor) => (
                          <SelectItem key={floor.id} value={floor.id}>
                            {floor.name ?? `Floor ${floor.number}`}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </Field>
                )}
              />
              {enumSelect("type", "Type", UNIT_TYPES)}
              {enumSelect("furnishing", "Furnishing", FURNISHING_LEVELS)}
              {numberField("bedrooms", "Bedrooms", 50)}
              {numberField("bathrooms", "Bathrooms", 50)}
              {textField("sizeSqm", "Size (sqm)", "120.5", "number")}
              {enumSelect("status", "Status", UNIT_STATUSES)}
              {enumSelect("listingType", "Listing", LISTING_TYPES)}
              {textField("rentPrice", "Rent (per year)", "95000", "number")}
              {textField("salePrice", "Sale price", "1800000", "number")}
              {referenceSelect("ownerId", "Owner", owners, "Building default")}
              {referenceSelect("agentId", "Agent", agents, "Building default")}
            </div>
            <Controller
              control={form.control}
              name="amenities"
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor="u-amenities">Amenities</FieldLabel>
                  <Input
                    {...field}
                    value={field.value ?? ""}
                    id="u-amenities"
                    placeholder="Balcony, Sea view, Maid's room"
                    aria-invalid={fieldState.invalid}
                  />
                  <FieldDescription>Comma-separated.</FieldDescription>
                  <FieldError errors={[fieldState.error]} />
                </Field>
              )}
            />
            <Controller
              control={form.control}
              name="description"
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor="u-description">Description</FieldLabel>
                  <Textarea
                    {...field}
                    value={field.value ?? ""}
                    id="u-description"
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
              {saving ? "Saving…" : isEdit ? "Save changes" : "Create unit"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
