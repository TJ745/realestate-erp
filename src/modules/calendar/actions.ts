"use server";

import { revalidatePath } from "next/cache";

import { writeAuditLog } from "@/lib/audit";
import { prisma } from "@/lib/db";
import { notify } from "@/lib/notify";
import { ActionError, createCompanyAction } from "@/lib/safe-action";
import type { TenantDb } from "@/lib/tenant";
import {
  createEventSchema,
  deleteEventSchema,
  updateEventSchema,
} from "@/modules/calendar/schemas";

/**
 * Date + times are stored as UTC instants built verbatim from the form
 * strings, and read back the same way — no timezone drift either side.
 */
function buildInstants(input: {
  date: string;
  startTime: string | null;
  endTime: string | null;
}) {
  const startsAt = new Date(
    `${input.date}T${input.startTime ?? "00:00"}:00.000Z`,
  );
  if (Number.isNaN(startsAt.getTime())) {
    throw new ActionError("Enter a valid date.");
  }
  const endsAt = input.endTime
    ? new Date(`${input.date}T${input.endTime}:00.000Z`)
    : null;
  if (endsAt && endsAt <= startsAt) {
    throw new ActionError("End time must be after the start time.");
  }
  return { startsAt, endsAt, allDay: !input.startTime };
}

async function assertEventRefs(
  db: TenantDb,
  companyId: string,
  input: { contactId: string | null; assignedToId: string | null },
) {
  if (input.contactId) {
    const contact = await db.contact.findUnique({
      where: { id: input.contactId },
      select: { id: true },
    });
    if (!contact) throw new ActionError("Contact not found.");
  }
  if (input.assignedToId) {
    const membership = await prisma.membership.findFirst({
      where: { companyId, userId: input.assignedToId, status: "ACTIVE" },
      select: { id: true },
    });
    if (!membership) throw new ActionError("Assignee is not an active member.");
  }
}

export const createEvent = createCompanyAction({
  schema: createEventSchema,
  permission: "calendar:manage",
  handler: async (input, { ctx, db, companyId }) => {
    await assertEventRefs(db, companyId, input);
    const { startsAt, endsAt, allDay } = buildInstants(input);
    const event = await db.calendarEvent.create({
      data: {
        companyId,
        title: input.title,
        type: input.type,
        startsAt,
        endsAt,
        allDay,
        location: input.location,
        notes: input.notes,
        contactId: input.contactId,
        assignedToId: input.assignedToId,
        createdById: ctx.user.id,
      },
    });
    if (input.assignedToId && input.assignedToId !== ctx.user.id) {
      await notify({
        companyId,
        userId: input.assignedToId,
        type: "calendar.assigned",
        title: "Event assigned to you",
        body: `${event.title} — ${input.date}${input.startTime ? ` ${input.startTime}` : ""}`,
        data: { eventId: event.id },
      });
    }
    await writeAuditLog({
      companyId,
      actorId: ctx.user.id,
      action: "calendar_event.create",
      entityType: "CalendarEvent",
      entityId: event.id,
      after: { title: event.title, type: event.type, date: input.date },
    });
    revalidatePath("/calendar");
    return { id: event.id };
  },
});

export const updateEvent = createCompanyAction({
  schema: updateEventSchema,
  permission: "calendar:manage",
  handler: async ({ id, ...input }, { ctx, db, companyId }) => {
    const before = await db.calendarEvent.findUnique({ where: { id } });
    if (!before) throw new ActionError("Event not found.");
    await assertEventRefs(db, companyId, input);
    const { startsAt, endsAt, allDay } = buildInstants(input);
    await db.calendarEvent.update({
      where: { id },
      data: {
        title: input.title,
        type: input.type,
        startsAt,
        endsAt,
        allDay,
        location: input.location,
        notes: input.notes,
        contactId: input.contactId,
        assignedToId: input.assignedToId,
      },
    });
    await writeAuditLog({
      companyId,
      actorId: ctx.user.id,
      action: "calendar_event.update",
      entityType: "CalendarEvent",
      entityId: id,
      before: { title: before.title },
      after: { title: input.title, date: input.date },
    });
    revalidatePath("/calendar");
    return { id };
  },
});

export const deleteEvent = createCompanyAction({
  schema: deleteEventSchema,
  permission: "calendar:manage",
  handler: async ({ id }, { ctx, db, companyId }) => {
    const event = await db.calendarEvent.findUnique({ where: { id } });
    if (!event) throw new ActionError("Event not found.");
    await db.calendarEvent.delete({ where: { id } });
    await writeAuditLog({
      companyId,
      actorId: ctx.user.id,
      action: "calendar_event.delete",
      entityType: "CalendarEvent",
      entityId: id,
      before: { title: event.title },
    });
    revalidatePath("/calendar");
    return { id };
  },
});
