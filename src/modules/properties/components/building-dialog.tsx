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
import { createBuilding, updateBuilding } from "@/modules/properties/actions";
import {
  updateBuildingSchema,
  type UpdateBuildingInput,
  type UpdateBuildingOutput,
} from "@/modules/properties/schemas";
import type { BuildingDetailDto } from "@/modules/properties/types";

const NONE = "none";

type Option = { id: string; name: string };

export function BuildingDialog({
  building,
  portfolios,
  branches,
  owners,
  agents,
  trigger,
}: {
  building?: BuildingDetailDto;
  portfolios: Option[];
  branches: Option[];
  owners: Option[];
  agents: Option[];
  trigger: React.ReactNode;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const isEdit = Boolean(building);

  const form = useForm<UpdateBuildingInput, unknown, UpdateBuildingOutput>({
    resolver: zodResolver(updateBuildingSchema),
    defaultValues: {
      id: building?.id ?? "new",
      name: building?.name ?? "",
      code: building?.code ?? "",
      portfolioId: building?.portfolioId ?? "",
      branchId: building?.branchId ?? "",
      address: building?.address ?? "",
      city: building?.city ?? "",
      country: building?.country ?? "",
      mapUrl: building?.mapUrl ?? "",
      yearBuilt: building?.yearBuilt?.toString() ?? "",
      amenities: building?.amenities.join(", ") ?? "",
      description: building?.description ?? "",
      ownerId: building?.ownerId ?? "",
      agentId: building?.agentId ?? "",
    },
  });

  async function onSubmit() {
    const values = form.getValues();
    setSaving(true);
    const result = isEdit
      ? await updateBuilding(values)
      : await createBuilding(values);
    setSaving(false);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    toast.success(isEdit ? "Building updated." : "Building created.");
    setOpen(false);
    if (!isEdit) {
      form.reset();
      router.push(`/properties/${result.data.id}`);
    }
    router.refresh();
  }

  function selectField(
    name: "portfolioId" | "branchId" | "ownerId" | "agentId",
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
            <FieldLabel htmlFor={`b-${name}`}>{label}</FieldLabel>
            <Select
              value={field.value ? field.value : NONE}
              onValueChange={(v) => field.onChange(v === NONE ? "" : v)}
            >
              <SelectTrigger id={`b-${name}`}>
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

  function textField(
    name: keyof UpdateBuildingInput,
    label: string,
    placeholder?: string,
  ) {
    return (
      <Controller
        control={form.control}
        name={name}
        render={({ field, fieldState }) => (
          <Field data-invalid={fieldState.invalid}>
            <FieldLabel htmlFor={`b-${name}`}>{label}</FieldLabel>
            <Input
              {...field}
              value={(field.value as string | undefined) ?? ""}
              id={`b-${name}`}
              placeholder={placeholder}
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
          <DialogTitle>{isEdit ? "Edit building" : "New building"}</DialogTitle>
          <DialogDescription>
            {isEdit
              ? "Update this building's details."
              : "Add a building to your portfolio."}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
          <FieldGroup>
            <div className="grid grid-cols-3 gap-4">
              <div className="col-span-2">
                {textField("name", "Name", "Marina Tower 1")}
              </div>
              {textField("code", "Code", "MAR-T1")}
            </div>
            <div className="grid grid-cols-2 gap-4">
              {portfolios.length > 0 &&
                selectField(
                  "portfolioId",
                  "Portfolio",
                  portfolios,
                  "No portfolio",
                )}
              {branches.length > 1 &&
                selectField("branchId", "Branch", branches, "No branch")}
              {textField("address", "Address")}
              {textField("city", "City", "Dubai")}
              {textField("country", "Country", "AE")}
              {textField("yearBuilt", "Year built", "2018")}
              {selectField("ownerId", "Owner (contact)", owners, "No owner")}
              {selectField("agentId", "Managing agent", agents, "No agent")}
            </div>
            <Controller
              control={form.control}
              name="mapUrl"
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor="b-mapUrl">Google Maps link</FieldLabel>
                  <Input
                    {...field}
                    value={field.value ?? ""}
                    id="b-mapUrl"
                    placeholder="https://maps.app.goo.gl/…"
                    aria-invalid={fieldState.invalid}
                  />
                  <FieldDescription>
                    Paste a link from Google Maps&apos; Share button. Shown as
                    a map on the public listing once a unit here is published.
                  </FieldDescription>
                  <FieldError errors={[fieldState.error]} />
                </Field>
              )}
            />
            <Controller
              control={form.control}
              name="amenities"
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor="b-amenities">Amenities</FieldLabel>
                  <Input
                    {...field}
                    value={field.value ?? ""}
                    id="b-amenities"
                    placeholder="Pool, Gym, Covered parking"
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
                  <FieldLabel htmlFor="b-description">Description</FieldLabel>
                  <Textarea
                    {...field}
                    value={field.value ?? ""}
                    id="b-description"
                    rows={3}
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
                  ? "Save changes"
                  : "Create building"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
