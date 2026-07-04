import { z } from "zod";

export const EVENT_TYPES = [
  "VIEWING",
  "MEETING",
  "CALL",
  "TASK",
  "OTHER",
] as const;
export type EventTypeValue = (typeof EVENT_TYPES)[number];

/** Sources feeding the unified calendar (manual + derived). */
export const CALENDAR_SOURCES = [
  "EVENT",
  "FOLLOW_UP",
  "LEASE_EXPIRY",
  "RENT_DUE",
  "SALE_PAYMENT",
  "MAINTENANCE",
] as const;
export type CalendarSourceValue = (typeof CALENDAR_SOURCES)[number];

const optionalId = z
  .string()
  .optional()
  .transform((v) => (v ? v : null));

const eventFields = {
  title: z.string().min(2, "Title is required").max(160),
  type: z.enum(EVENT_TYPES),
  date: z
    .string()
    .min(1, "Date is required")
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Enter a valid date"),
  startTime: z
    .string()
    .regex(/^([01]?\d|2[0-3]):[0-5]\d$/, "Use HH:MM")
    .or(z.literal(""))
    .optional()
    .transform((v) => v || null),
  endTime: z
    .string()
    .regex(/^([01]?\d|2[0-3]):[0-5]\d$/, "Use HH:MM")
    .or(z.literal(""))
    .optional()
    .transform((v) => v || null),
  location: z
    .string()
    .max(200)
    .transform((v) => v || null),
  notes: z
    .string()
    .max(1000)
    .transform((v) => v || null),
  contactId: optionalId,
  assignedToId: optionalId,
};

export const createEventSchema = z.object(eventFields);
export type CreateEventInput = z.input<typeof createEventSchema>;

export const updateEventSchema = z.object({
  id: z.string().min(1),
  ...eventFields,
});
export type UpdateEventInput = z.input<typeof updateEventSchema>;
export type UpdateEventOutput = z.output<typeof updateEventSchema>;

export const deleteEventSchema = z.object({ id: z.string().min(1) });
