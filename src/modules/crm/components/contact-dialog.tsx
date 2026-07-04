"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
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
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { createContact, updateContact } from "@/modules/crm/contact-actions";
import {
  CONTACT_TYPES,
  updateContactSchema,
  type UpdateContactInput,
  type UpdateContactOutput,
} from "@/modules/crm/schemas";
import type { ContactDetailDto, MemberOption } from "@/modules/crm/types";

const TYPE_LABELS: Record<(typeof CONTACT_TYPES)[number], string> = {
  BUYER: "Buyer",
  SELLER: "Seller",
  INVESTOR: "Investor",
  LANDLORD: "Landlord",
  TENANT: "Tenant",
  CORPORATE: "Corporate",
};

const UNASSIGNED = "unassigned";

export function ContactDialog({
  contact,
  members,
  branches,
  trigger,
}: {
  contact?: ContactDetailDto;
  members: MemberOption[];
  branches: { id: string; name: string }[];
  trigger: React.ReactNode;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const isEdit = Boolean(contact);

  const form = useForm<UpdateContactInput, unknown, UpdateContactOutput>({
    resolver: zodResolver(updateContactSchema),
    defaultValues: {
      id: contact?.id ?? "new",
      firstName: contact?.firstName ?? "",
      lastName: contact?.lastName ?? "",
      types: contact?.types ?? [],
      email: contact?.email ?? "",
      phone: contact?.phone ?? "",
      whatsapp: contact?.whatsapp ?? "",
      organization: contact?.organization ?? "",
      jobTitle: contact?.jobTitle ?? "",
      nationality: contact?.nationality ?? "",
      address: contact?.address ?? "",
      city: contact?.city ?? "",
      source: contact?.source ?? "",
      tags: contact?.tags.join(", ") ?? "",
      assignedToId: contact?.assignedToId ?? "",
      branchId: contact?.branchId ?? "",
    },
  });

  async function onSubmit() {
    const values = form.getValues();
    setSaving(true);
    const result = isEdit
      ? await updateContact(values)
      : await createContact(values);
    setSaving(false);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    toast.success(isEdit ? "Contact updated." : "Contact created.");
    setOpen(false);
    if (!isEdit) {
      form.reset();
      router.push(`/contacts/${result.data.id}`);
    }
    router.refresh();
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="max-h-[90svh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{isEdit ? "Edit contact" : "New contact"}</DialogTitle>
          <DialogDescription>
            {isEdit
              ? "Update this contact's details."
              : "Add a person or company to your CRM."}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
          <FieldGroup>
            <div className="grid grid-cols-2 gap-4">
              <Controller
                control={form.control}
                name="firstName"
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor="c-first">First name</FieldLabel>
                    <Input {...field} id="c-first" aria-invalid={fieldState.invalid} />
                    <FieldError errors={[fieldState.error]} />
                  </Field>
                )}
              />
              <Controller
                control={form.control}
                name="lastName"
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor="c-last">Last name</FieldLabel>
                    <Input {...field} id="c-last" aria-invalid={fieldState.invalid} />
                    <FieldError errors={[fieldState.error]} />
                  </Field>
                )}
              />
            </div>
            <Controller
              control={form.control}
              name="types"
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel>Contact type</FieldLabel>
                  <div className="grid grid-cols-3 gap-2">
                    {CONTACT_TYPES.map((type) => (
                      <div key={type} className="flex items-center gap-2">
                        <Checkbox
                          id={`type-${type}`}
                          checked={field.value?.includes(type)}
                          onCheckedChange={(checked) => {
                            const current = field.value ?? [];
                            field.onChange(
                              checked === true
                                ? [...current, type]
                                : current.filter((t) => t !== type),
                            );
                          }}
                        />
                        <Label
                          htmlFor={`type-${type}`}
                          className="text-sm font-normal"
                        >
                          {TYPE_LABELS[type]}
                        </Label>
                      </div>
                    ))}
                  </div>
                  <FieldError errors={[fieldState.error]} />
                </Field>
              )}
            />
            <div className="grid grid-cols-2 gap-4">
              <Controller
                control={form.control}
                name="email"
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor="c-email">Email</FieldLabel>
                    <Input
                      {...field}
                      value={field.value ?? ""}
                      id="c-email"
                      type="email"
                      aria-invalid={fieldState.invalid}
                    />
                    <FieldError errors={[fieldState.error]} />
                  </Field>
                )}
              />
              <Controller
                control={form.control}
                name="phone"
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor="c-phone">Phone</FieldLabel>
                    <Input
                      {...field}
                      value={field.value ?? ""}
                      id="c-phone"
                      aria-invalid={fieldState.invalid}
                    />
                    <FieldError errors={[fieldState.error]} />
                  </Field>
                )}
              />
              <Controller
                control={form.control}
                name="whatsapp"
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor="c-whatsapp">WhatsApp</FieldLabel>
                    <Input
                      {...field}
                      value={field.value ?? ""}
                      id="c-whatsapp"
                      aria-invalid={fieldState.invalid}
                    />
                    <FieldError errors={[fieldState.error]} />
                  </Field>
                )}
              />
              <Controller
                control={form.control}
                name="nationality"
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor="c-nationality">Nationality</FieldLabel>
                    <Input
                      {...field}
                      value={field.value ?? ""}
                      id="c-nationality"
                      aria-invalid={fieldState.invalid}
                    />
                    <FieldError errors={[fieldState.error]} />
                  </Field>
                )}
              />
              <Controller
                control={form.control}
                name="organization"
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor="c-org">Organization</FieldLabel>
                    <Input
                      {...field}
                      value={field.value ?? ""}
                      id="c-org"
                      aria-invalid={fieldState.invalid}
                    />
                    <FieldError errors={[fieldState.error]} />
                  </Field>
                )}
              />
              <Controller
                control={form.control}
                name="jobTitle"
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor="c-job">Job title</FieldLabel>
                    <Input
                      {...field}
                      value={field.value ?? ""}
                      id="c-job"
                      aria-invalid={fieldState.invalid}
                    />
                    <FieldError errors={[fieldState.error]} />
                  </Field>
                )}
              />
              <Controller
                control={form.control}
                name="city"
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor="c-city">City</FieldLabel>
                    <Input
                      {...field}
                      value={field.value ?? ""}
                      id="c-city"
                      aria-invalid={fieldState.invalid}
                    />
                    <FieldError errors={[fieldState.error]} />
                  </Field>
                )}
              />
              <Controller
                control={form.control}
                name="address"
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor="c-address">Address</FieldLabel>
                    <Input
                      {...field}
                      value={field.value ?? ""}
                      id="c-address"
                      aria-invalid={fieldState.invalid}
                    />
                    <FieldError errors={[fieldState.error]} />
                  </Field>
                )}
              />
              <Controller
                control={form.control}
                name="source"
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor="c-source">Source</FieldLabel>
                    <Input
                      {...field}
                      value={field.value ?? ""}
                      id="c-source"
                      placeholder="Website, Referral…"
                      aria-invalid={fieldState.invalid}
                    />
                    <FieldError errors={[fieldState.error]} />
                  </Field>
                )}
              />
              <Controller
                control={form.control}
                name="assignedToId"
                render={({ field }) => (
                  <Field>
                    <FieldLabel htmlFor="c-assignee">Assigned to</FieldLabel>
                    <Select
                      value={field.value ? field.value : UNASSIGNED}
                      onValueChange={(v) =>
                        field.onChange(v === UNASSIGNED ? "" : v)
                      }
                    >
                      <SelectTrigger id="c-assignee">
                        <SelectValue placeholder="Unassigned" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value={UNASSIGNED}>Unassigned</SelectItem>
                        {members.map((member) => (
                          <SelectItem key={member.id} value={member.id}>
                            {member.name}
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
              name="tags"
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor="c-tags">Tags</FieldLabel>
                  <Input
                    {...field}
                    value={field.value ?? ""}
                    id="c-tags"
                    placeholder="vip, off-plan, cash-buyer"
                    aria-invalid={fieldState.invalid}
                  />
                  <FieldDescription>Comma-separated.</FieldDescription>
                  <FieldError errors={[fieldState.error]} />
                </Field>
              )}
            />
            {branches.length > 1 && (
              <Controller
                control={form.control}
                name="branchId"
                render={({ field }) => (
                  <Field>
                    <FieldLabel htmlFor="c-branch">Branch</FieldLabel>
                    <Select
                      value={field.value ? field.value : UNASSIGNED}
                      onValueChange={(v) =>
                        field.onChange(v === UNASSIGNED ? "" : v)
                      }
                    >
                      <SelectTrigger id="c-branch">
                        <SelectValue placeholder="No branch" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value={UNASSIGNED}>No branch</SelectItem>
                        {branches.map((branch) => (
                          <SelectItem key={branch.id} value={branch.id}>
                            {branch.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </Field>
                )}
              />
            )}
          </FieldGroup>
          <DialogFooter className="mt-6">
            <Button type="submit" disabled={saving}>
              {saving
                ? "Saving…"
                : isEdit
                  ? "Save changes"
                  : "Create contact"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
