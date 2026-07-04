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
import { createEvent, updateEvent } from "@/modules/calendar/actions";
import {
  EVENT_TYPES,
  updateEventSchema,
  type UpdateEventInput,
  type UpdateEventOutput,
} from "@/modules/calendar/schemas";
import type {
  EventAssigneeOption,
  EventContactOption,
  EventDetailDto,
} from "@/modules/calendar/types";

const NONE = "none";

const TYPE_LABELS: Record<string, string> = {
  VIEWING: "Viewing",
  MEETING: "Meeting",
  CALL: "Call",
  TASK: "Task",
  OTHER: "Other",
};

export function EventDialog({
  event,
  defaultDate,
  contacts,
  members,
  trigger,
}: {
  event?: EventDetailDto;
  defaultDate?: string;
  contacts: EventContactOption[];
  members: EventAssigneeOption[];
  trigger: React.ReactNode;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const isEdit = Boolean(event);

  const form = useForm<UpdateEventInput, unknown, UpdateEventOutput>({
    resolver: zodResolver(updateEventSchema),
    defaultValues: {
      id: event?.id ?? "new",
      title: event?.title ?? "",
      type: event?.type ?? "VIEWING",
      date: event?.date ?? defaultDate ?? new Date().toISOString().slice(0, 10),
      startTime: event?.startTime ?? "",
      endTime: event?.endTime ?? "",
      location: event?.location ?? "",
      notes: event?.notes ?? "",
      contactId: event?.contactId ?? "",
      assignedToId: event?.assignedToId ?? "",
    },
  });

  async function onSubmit() {
    const values = form.getValues();
    setSaving(true);
    const result = isEdit
      ? await updateEvent(values)
      : await createEvent(values);
    setSaving(false);
    if (!result.ok) {
      toast.error(
        result.fieldErrors?.startTime?.[0] ??
          result.fieldErrors?.date?.[0] ??
          result.error,
      );
      return;
    }
    toast.success(isEdit ? "Event updated." : "Event scheduled.");
    setOpen(false);
    if (!isEdit) form.reset();
    router.refresh();
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="max-h-[90svh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{isEdit ? "Edit event" : "New event"}</DialogTitle>
          <DialogDescription>
            Viewings, meetings, and calls — deadlines from leases, payments,
            and tickets appear automatically.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
          <FieldGroup>
            <Controller
              control={form.control}
              name="title"
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor="ev-title">Title</FieldLabel>
                  <Input
                    {...field}
                    id="ev-title"
                    placeholder="Viewing — Marina Tower 1 · 1204"
                    aria-invalid={fieldState.invalid}
                  />
                  <FieldError errors={[fieldState.error]} />
                </Field>
              )}
            />
            <div className="grid grid-cols-2 gap-4">
              <Controller
                control={form.control}
                name="type"
                render={({ field }) => (
                  <Field>
                    <FieldLabel htmlFor="ev-type">Type</FieldLabel>
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger id="ev-type">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {EVENT_TYPES.map((type) => (
                          <SelectItem key={type} value={type}>
                            {TYPE_LABELS[type]}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </Field>
                )}
              />
              <Controller
                control={form.control}
                name="date"
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor="ev-date">Date</FieldLabel>
                    <Input
                      {...field}
                      id="ev-date"
                      type="date"
                      aria-invalid={fieldState.invalid}
                    />
                    <FieldError errors={[fieldState.error]} />
                  </Field>
                )}
              />
              <Controller
                control={form.control}
                name="startTime"
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor="ev-start">Start time</FieldLabel>
                    <Input
                      {...field}
                      value={field.value ?? ""}
                      id="ev-start"
                      type="time"
                      aria-invalid={fieldState.invalid}
                    />
                    <FieldDescription>Empty = all-day.</FieldDescription>
                    <FieldError errors={[fieldState.error]} />
                  </Field>
                )}
              />
              <Controller
                control={form.control}
                name="endTime"
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor="ev-end">End time</FieldLabel>
                    <Input
                      {...field}
                      value={field.value ?? ""}
                      id="ev-end"
                      type="time"
                      aria-invalid={fieldState.invalid}
                    />
                    <FieldError errors={[fieldState.error]} />
                  </Field>
                )}
              />
              <Controller
                control={form.control}
                name="contactId"
                render={({ field }) => (
                  <Field>
                    <FieldLabel htmlFor="ev-contact">Contact</FieldLabel>
                    <Select
                      value={field.value ? field.value : NONE}
                      onValueChange={(v) => field.onChange(v === NONE ? "" : v)}
                    >
                      <SelectTrigger id="ev-contact">
                        <SelectValue placeholder="No contact" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value={NONE}>No contact</SelectItem>
                        {contacts.map((contact) => (
                          <SelectItem key={contact.id} value={contact.id}>
                            {contact.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </Field>
                )}
              />
              <Controller
                control={form.control}
                name="assignedToId"
                render={({ field }) => (
                  <Field>
                    <FieldLabel htmlFor="ev-assignee">Assigned to</FieldLabel>
                    <Select
                      value={field.value ? field.value : NONE}
                      onValueChange={(v) => field.onChange(v === NONE ? "" : v)}
                    >
                      <SelectTrigger id="ev-assignee">
                        <SelectValue placeholder="Unassigned" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value={NONE}>Unassigned</SelectItem>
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
              name="location"
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor="ev-location">Location</FieldLabel>
                  <Input
                    {...field}
                    value={field.value ?? ""}
                    id="ev-location"
                    placeholder="Sales office, unit, video call…"
                    aria-invalid={fieldState.invalid}
                  />
                  <FieldError errors={[fieldState.error]} />
                </Field>
              )}
            />
            <Controller
              control={form.control}
              name="notes"
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor="ev-notes">Notes</FieldLabel>
                  <Textarea
                    {...field}
                    value={field.value ?? ""}
                    id="ev-notes"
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
              {saving ? "Saving…" : isEdit ? "Save changes" : "Schedule event"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
