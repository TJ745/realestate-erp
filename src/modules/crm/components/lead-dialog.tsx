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
import { createLead, updateLead } from "@/modules/crm/lead-actions";
import {
  LEAD_INTERESTS,
  LEAD_PRIORITIES,
  updateLeadSchema,
  type UpdateLeadInput,
  type UpdateLeadOutput,
} from "@/modules/crm/schemas";
import type {
  ContactOption,
  LeadDetailDto,
  MemberOption,
} from "@/modules/crm/types";

const UNASSIGNED = "unassigned";

const INTEREST_LABELS: Record<(typeof LEAD_INTERESTS)[number], string> = {
  BUY: "Buy",
  RENT: "Rent",
  SELL: "Sell",
  INVEST: "Invest",
};

const PRIORITY_LABELS: Record<(typeof LEAD_PRIORITIES)[number], string> = {
  LOW: "Low",
  MEDIUM: "Medium",
  HIGH: "High",
  URGENT: "Urgent",
};

export function LeadDialog({
  lead,
  contacts,
  members,
  trigger,
}: {
  lead?: LeadDetailDto;
  contacts: ContactOption[];
  members: MemberOption[];
  trigger: React.ReactNode;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const isEdit = Boolean(lead);

  const form = useForm<UpdateLeadInput, unknown, UpdateLeadOutput>({
    resolver: zodResolver(updateLeadSchema),
    defaultValues: {
      id: lead?.id ?? "new",
      title: lead?.title ?? "",
      contactId: lead?.contactId ?? "",
      interest: lead?.interest ?? "BUY",
      priority: lead?.priority ?? "MEDIUM",
      budgetMin: lead?.budgetMin?.toString() ?? "",
      budgetMax: lead?.budgetMax?.toString() ?? "",
      source: lead?.source ?? "",
      score: lead?.score ?? 0,
      expectedCloseDate: lead?.expectedCloseDate?.slice(0, 10) ?? "",
      assignedToId: lead?.assignedToId ?? "",
      branchId: lead?.branchId ?? "",
    },
  });

  async function onSubmit() {
    const values = form.getValues();
    setSaving(true);
    const result = isEdit
      ? await updateLead(values)
      : await createLead(values);
    setSaving(false);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    toast.success(isEdit ? "Lead updated." : "Lead created.");
    setOpen(false);
    if (!isEdit) form.reset();
    router.refresh();
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="max-h-[90svh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{isEdit ? "Edit lead" : "New lead"}</DialogTitle>
          <DialogDescription>
            {isEdit
              ? "Update this lead's details."
              : "Track a new opportunity through the pipeline."}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
          <FieldGroup>
            <Controller
              control={form.control}
              name="title"
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor="l-title">Title</FieldLabel>
                  <Input
                    {...field}
                    id="l-title"
                    placeholder="2BR apartment in Marina, up to 1.8M"
                    aria-invalid={fieldState.invalid}
                  />
                  <FieldError errors={[fieldState.error]} />
                </Field>
              )}
            />
            <Controller
              control={form.control}
              name="contactId"
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor="l-contact">Contact</FieldLabel>
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger
                      id="l-contact"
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
            <div className="grid grid-cols-2 gap-4">
              <Controller
                control={form.control}
                name="interest"
                render={({ field }) => (
                  <Field>
                    <FieldLabel htmlFor="l-interest">Interest</FieldLabel>
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger id="l-interest">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {LEAD_INTERESTS.map((interest) => (
                          <SelectItem key={interest} value={interest}>
                            {INTEREST_LABELS[interest]}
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
                    <FieldLabel htmlFor="l-priority">Priority</FieldLabel>
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger id="l-priority">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {LEAD_PRIORITIES.map((priority) => (
                          <SelectItem key={priority} value={priority}>
                            {PRIORITY_LABELS[priority]}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </Field>
                )}
              />
              <Controller
                control={form.control}
                name="budgetMin"
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor="l-budget-min">Budget min</FieldLabel>
                    <Input
                      {...field}
                      value={field.value ?? ""}
                      id="l-budget-min"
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
                name="budgetMax"
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor="l-budget-max">Budget max</FieldLabel>
                    <Input
                      {...field}
                      value={field.value ?? ""}
                      id="l-budget-max"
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
                name="expectedCloseDate"
                render={({ field }) => (
                  <Field>
                    <FieldLabel htmlFor="l-close">Expected close</FieldLabel>
                    <Input
                      {...field}
                      value={field.value ?? ""}
                      id="l-close"
                      type="date"
                    />
                  </Field>
                )}
              />
              <Controller
                control={form.control}
                name="score"
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor="l-score">Score (0–100)</FieldLabel>
                    <Input
                      {...field}
                      value={(field.value as number | string | undefined) ?? 0}
                      id="l-score"
                      type="number"
                      min={0}
                      max={100}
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
                    <FieldLabel htmlFor="l-source">Source</FieldLabel>
                    <Input
                      {...field}
                      value={field.value ?? ""}
                      id="l-source"
                      placeholder="Bayut, Website…"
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
                    <FieldLabel htmlFor="l-assignee">Assigned to</FieldLabel>
                    <Select
                      value={field.value ? field.value : UNASSIGNED}
                      onValueChange={(v) =>
                        field.onChange(v === UNASSIGNED ? "" : v)
                      }
                    >
                      <SelectTrigger id="l-assignee">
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
          </FieldGroup>
          <DialogFooter className="mt-6">
            <Button type="submit" disabled={saving}>
              {saving ? "Saving…" : isEdit ? "Save changes" : "Create lead"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
