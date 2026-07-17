import type { Metadata } from "next";
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Pencil,
  Plus,
} from "lucide-react";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { hasPermission, requirePermission } from "@/lib/auth/session";
import { prisma } from "@/lib/db";
import { cn } from "@/lib/utils";
import { DeleteEventButton } from "@/modules/calendar/components/delete-event-button";
import { EventDialog } from "@/modules/calendar/components/event-dialog";
import { getMonthItems } from "@/modules/calendar/queries";
import type {
  CalendarSourceValue,
} from "@/modules/calendar/schemas";
import type { EventDetailDto } from "@/modules/calendar/types";

export const metadata: Metadata = { title: "Calendar" };

const SOURCE_META: Record<
  CalendarSourceValue,
  { label: string; chip: string; dot: string }
> = {
  EVENT: {
    label: "Events",
    chip: "border-violet-400/40 text-violet-300",
    dot: "bg-violet-400",
  },
  FOLLOW_UP: {
    label: "Follow-ups",
    chip: "border-sky-400/40 text-sky-300",
    dot: "bg-sky-400",
  },
  LEASE_EXPIRY: {
    label: "Lease expiry",
    chip: "border-red-400/40 text-red-300",
    dot: "bg-red-400",
  },
  RENT_DUE: {
    label: "Rent due",
    chip: "border-amber-400/40 text-amber-300",
    dot: "bg-amber-400",
  },
  SALE_PAYMENT: {
    label: "Sale payments",
    chip: "border-emerald-400/40 text-emerald-300",
    dot: "bg-emerald-400",
  },
  MAINTENANCE: {
    label: "Maintenance",
    chip: "border-orange-400/40 text-orange-300",
    dot: "bg-orange-400",
  },
};

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

function monthTitle(year: number, month: number): string {
  return new Date(Date.UTC(year, month - 1, 1)).toLocaleDateString("en", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}

function shiftMonth(year: number, month: number, delta: number): string {
  const d = new Date(Date.UTC(year, month - 1 + delta, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
}

export default async function CalendarPage({
  searchParams,
}: {
  searchParams: Promise<{ month?: string; day?: string }>;
}) {
  const ctx = await requirePermission("calendar:view");
  const companyId = ctx.membership.companyId;
  const { month: rawMonth, day: rawDay } = await searchParams;

  const today = new Date().toISOString().slice(0, 10);
  const monthKey = /^\d{4}-\d{2}$/.test(rawMonth ?? "")
    ? (rawMonth as string)
    : today.slice(0, 7);
  const [year, month] = monthKey.split("-").map(Number);
  const selectedDay =
    /^\d{4}-\d{2}-\d{2}$/.test(rawDay ?? "") && rawDay!.startsWith(monthKey)
      ? (rawDay as string)
      : today.startsWith(monthKey)
        ? today
        : `${monthKey}-01`;

  const [items, contactRows, membershipRows, dayEvents] = await Promise.all([
    getMonthItems(companyId, year, month, ctx.membership.company.currency),
    prisma.contact.findMany({
      where: { companyId, status: "ACTIVE" },
      select: { id: true, firstName: true, lastName: true },
      orderBy: { firstName: "asc" },
      take: 500,
    }),
    prisma.membership.findMany({
      where: { companyId, status: "ACTIVE" },
      select: { user: { select: { id: true, name: true } } },
    }),
    prisma.calendarEvent.findMany({
      where: {
        companyId,
        startsAt: {
          gte: new Date(`${selectedDay}T00:00:00.000Z`),
          lt: new Date(
            new Date(`${selectedDay}T00:00:00.000Z`).getTime() +
              24 * 60 * 60 * 1000,
          ),
        },
      },
    }),
  ]);

  const contacts = contactRows.map((c) => ({
    id: c.id,
    name: `${c.firstName} ${c.lastName}`,
  }));
  const members = membershipRows.map((m) => m.user);

  const eventDtos = new Map<string, EventDetailDto>(
    dayEvents.map((e) => [
      e.id,
      {
        id: e.id,
        title: e.title,
        type: e.type,
        date: e.startsAt.toISOString().slice(0, 10),
        startTime: e.allDay ? null : e.startsAt.toISOString().slice(11, 16),
        endTime: e.endsAt?.toISOString().slice(11, 16) ?? null,
        location: e.location,
        notes: e.notes,
        contactId: e.contactId,
        assignedToId: e.assignedToId,
      },
    ]),
  );

  // Build the month grid (Monday-first).
  const firstDay = new Date(Date.UTC(year, month - 1, 1));
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const leadingBlanks = (firstDay.getUTCDay() + 6) % 7;
  const cells: (string | null)[] = [
    ...Array.from({ length: leadingBlanks }, () => null),
    ...Array.from(
      { length: daysInMonth },
      (_, i) => `${monthKey}-${String(i + 1).padStart(2, "0")}`,
    ),
  ];
  while (cells.length % 7 !== 0) cells.push(null);

  const itemsByDay = new Map<string, typeof items>();
  for (const item of items) {
    const bucket = itemsByDay.get(item.day) ?? [];
    bucket.push(item);
    itemsByDay.set(item.day, bucket);
  }
  const selectedItems = itemsByDay.get(selectedDay) ?? [];
  const canManage = hasPermission(ctx, "calendar:manage");

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex size-10 items-center justify-center rounded-lg bg-slate-500/10">
            <CalendarDays className="size-5 text-slate-400" />
          </div>
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">
              Calendar
            </h1>
            <p className="text-sm text-muted-foreground">
              Viewings, meetings, follow-ups, lease expiries, rent due, and
              maintenance in one view
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="icon" className="size-8" asChild>
            <Link
              href={`/calendar?month=${shiftMonth(year, month, -1)}`}
              aria-label="Previous month"
            >
              <ChevronLeft className="size-4" />
            </Link>
          </Button>
          <span className="min-w-36 text-center text-sm font-medium">
            {monthTitle(year, month)}
          </span>
          <Button variant="outline" size="icon" className="size-8" asChild>
            <Link
              href={`/calendar?month=${shiftMonth(year, month, 1)}`}
              aria-label="Next month"
            >
              <ChevronRight className="size-4" />
            </Link>
          </Button>
          <Button variant="outline" size="sm" asChild>
            <Link href="/calendar">Today</Link>
          </Button>
          {canManage && (
            <EventDialog
              defaultDate={selectedDay}
              contacts={contacts}
              members={members}
              trigger={
                <Button size="sm">
                  <Plus className="size-4" />
                  New event
                </Button>
              }
            />
          )}
        </div>
      </div>

      <div className="flex flex-wrap gap-3 text-xs text-muted-foreground">
        {Object.entries(SOURCE_META).map(([source, meta]) => (
          <span key={source} className="flex items-center gap-1.5">
            <span className={cn("size-2 rounded-full", meta.dot)} />
            {meta.label}
          </span>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <div className="grid grid-cols-7 border-b text-center text-xs font-medium text-muted-foreground">
            {WEEKDAYS.map((weekday) => (
              <div key={weekday} className="py-2">
                {weekday}
              </div>
            ))}
          </div>
          <div className="grid grid-cols-7 overflow-hidden rounded-b-md border border-t-0">
            {cells.map((day, index) => {
              if (day === null) {
                return (
                  <div
                    key={`blank-${index}`}
                    className="min-h-24 border-b border-r bg-muted/20"
                  />
                );
              }
              const dayItems = itemsByDay.get(day) ?? [];
              const isSelected = day === selectedDay;
              const isToday = day === today;
              return (
                <Link
                  key={day}
                  href={`/calendar?month=${monthKey}&day=${day}`}
                  className={cn(
                    "flex min-h-24 flex-col gap-1 border-b border-r p-1.5 transition-colors hover:bg-accent/40",
                    isSelected && "bg-accent/60",
                  )}
                >
                  <span
                    className={cn(
                      "flex size-6 items-center justify-center rounded-full text-xs",
                      isToday
                        ? "bg-primary font-semibold text-primary-foreground"
                        : "text-muted-foreground",
                    )}
                  >
                    {Number(day.slice(8, 10))}
                  </span>
                  <div className="flex flex-col gap-0.5">
                    {dayItems.slice(0, 3).map((item) => (
                      <span
                        key={item.id}
                        className={cn(
                          "truncate rounded border px-1 text-[10px] leading-4",
                          SOURCE_META[item.source].chip,
                        )}
                      >
                        {item.time && `${item.time} `}
                        {item.title}
                      </span>
                    ))}
                    {dayItems.length > 3 && (
                      <span className="px-1 text-[10px] text-muted-foreground">
                        +{dayItems.length - 3} more
                      </span>
                    )}
                  </div>
                </Link>
              );
            })}
          </div>
        </div>

        <div className="space-y-3">
          <h2 className="flex items-center gap-2 text-base font-semibold">
            <CalendarDays className="size-4" />
            {new Date(`${selectedDay}T00:00:00.000Z`).toLocaleDateString(
              "en",
              {
                weekday: "long",
                day: "numeric",
                month: "long",
                timeZone: "UTC",
              },
            )}
          </h2>
          {selectedItems.length === 0 ? (
            <p className="rounded-md border border-dashed py-10 text-center text-sm text-muted-foreground">
              Nothing scheduled for this day.
            </p>
          ) : (
            <ol className="space-y-2">
              {selectedItems.map((item) => {
                const eventDto = item.eventId
                  ? eventDtos.get(item.eventId)
                  : undefined;
                const body = (
                  <>
                    <div className="flex items-center gap-2">
                      <span
                        className={cn(
                          "size-2 shrink-0 rounded-full",
                          SOURCE_META[item.source].dot,
                        )}
                      />
                      <span className="min-w-0 flex-1 truncate text-sm font-medium">
                        {item.title}
                      </span>
                      {item.time && (
                        <span className="text-xs text-muted-foreground">
                          {item.time}
                        </span>
                      )}
                    </div>
                    {item.subtitle && (
                      <p className="pl-4 text-xs text-muted-foreground">
                        {item.subtitle}
                      </p>
                    )}
                  </>
                );
                return (
                  <li
                    key={item.id}
                    className="flex items-start gap-1 rounded-md border p-2"
                  >
                    {item.href ? (
                      <Link
                        href={item.href}
                        className="min-w-0 flex-1 hover:underline"
                      >
                        {body}
                      </Link>
                    ) : (
                      <div className="min-w-0 flex-1">{body}</div>
                    )}
                    {canManage && eventDto && (
                      <div className="flex shrink-0 items-center">
                        <EventDialog
                          event={eventDto}
                          contacts={contacts}
                          members={members}
                          trigger={
                            <Button
                              variant="ghost"
                              size="icon"
                              className="size-7 text-muted-foreground"
                            >
                              <Pencil className="size-3.5" />
                              <span className="sr-only">Edit event</span>
                            </Button>
                          }
                        />
                        <DeleteEventButton eventId={eventDto.id} />
                      </div>
                    )}
                  </li>
                );
              })}
            </ol>
          )}
        </div>
      </div>
    </div>
  );
}
