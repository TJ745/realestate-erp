import type {
  CalendarSourceValue,
  EventTypeValue,
} from "@/modules/calendar/schemas";

/** One unified calendar entry — manual event or derived deadline. */
export type CalendarItem = {
  id: string;
  /** "YYYY-MM-DD" local day bucket. */
  day: string;
  /** "HH:MM" when time-specific; null for all-day/deadline items. */
  time: string | null;
  title: string;
  subtitle: string | null;
  source: CalendarSourceValue;
  /** Link to the underlying record (lease, ticket, …); null for events. */
  href: string | null;
  /** Only manual events are editable/deletable. */
  eventId: string | null;
};

export type EventDetailDto = {
  id: string;
  title: string;
  type: EventTypeValue;
  date: string; // YYYY-MM-DD
  startTime: string | null;
  endTime: string | null;
  location: string | null;
  notes: string | null;
  contactId: string | null;
  assignedToId: string | null;
};

export type EventContactOption = { id: string; name: string };
export type EventAssigneeOption = { id: string; name: string };
