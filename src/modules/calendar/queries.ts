import "server-only";

import { prisma } from "@/lib/db";
import { formatMoney } from "@/lib/format";
import type { CalendarItem } from "@/modules/calendar/types";

function dayKey(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function timeKey(date: Date): string {
  return date.toISOString().slice(11, 16);
}

/**
 * Unified month view: manual events plus deadlines derived live from
 * leases, rent/sale payments, maintenance schedules, and follow-ups.
 */
export async function getMonthItems(
  companyId: string,
  year: number,
  month: number, // 1-12
  currency: string,
): Promise<CalendarItem[]> {
  const start = new Date(Date.UTC(year, month - 1, 1));
  const end = new Date(Date.UTC(year, month, 1));
  const range = { gte: start, lt: end };

  const [events, tasks, leases, rentPayments, salePayments, tickets] =
    await Promise.all([
      prisma.calendarEvent.findMany({
        where: { companyId, startsAt: range },
        include: {
          contact: { select: { firstName: true, lastName: true } },
          assignedTo: { select: { name: true } },
        },
      }),
      prisma.activity.findMany({
        where: { companyId, type: "TASK", completedAt: null, dueAt: range },
        include: {
          contact: { select: { id: true, firstName: true, lastName: true } },
        },
      }),
      prisma.lease.findMany({
        where: { companyId, status: "ACTIVE", endDate: range },
        include: {
          tenant: { select: { firstName: true, lastName: true } },
          unit: {
            select: { unitNumber: true, building: { select: { name: true } } },
          },
        },
      }),
      prisma.rentPayment.findMany({
        where: { companyId, status: "PENDING", dueDate: range },
        include: {
          lease: {
            select: {
              id: true,
              leaseNumber: true,
              tenant: { select: { firstName: true, lastName: true } },
            },
          },
        },
      }),
      prisma.salePayment.findMany({
        where: { companyId, status: "PENDING", dueDate: range },
        include: {
          sale: {
            select: {
              id: true,
              saleNumber: true,
              buyer: { select: { firstName: true, lastName: true } },
            },
          },
        },
      }),
      prisma.maintenanceTicket.findMany({
        where: {
          companyId,
          scheduledAt: range,
          status: { in: ["APPROVED", "ASSIGNED", "IN_PROGRESS"] },
        },
        include: {
          building: { select: { name: true } },
          unit: { select: { unitNumber: true } },
        },
      }),
    ]);

  const items: CalendarItem[] = [
    ...events.map((e): CalendarItem => ({
      id: `event-${e.id}`,
      day: dayKey(e.startsAt),
      time: e.allDay ? null : timeKey(e.startsAt),
      title: e.title,
      subtitle:
        [
          e.contact ? `${e.contact.firstName} ${e.contact.lastName}` : null,
          e.assignedTo?.name,
          e.location,
        ]
          .filter(Boolean)
          .join(" · ") || null,
      source: "EVENT",
      href: null,
      eventId: e.id,
    })),
    ...tasks.map((t): CalendarItem => ({
      id: `task-${t.id}`,
      day: dayKey(t.dueAt!),
      time: timeKey(t.dueAt!) === "00:00" ? null : timeKey(t.dueAt!),
      title: t.content.length > 60 ? `${t.content.slice(0, 60)}…` : t.content,
      subtitle: t.contact
        ? `Follow-up · ${t.contact.firstName} ${t.contact.lastName}`
        : "Follow-up",
      source: "FOLLOW_UP",
      href: t.leadId
        ? `/leads/${t.leadId}`
        : t.contact
          ? `/contacts/${t.contact.id}`
          : null,
      eventId: null,
    })),
    ...leases.map((l): CalendarItem => ({
      id: `lease-${l.id}`,
      day: dayKey(l.endDate),
      time: null,
      title: `${l.leaseNumber} expires`,
      subtitle: `${l.tenant.firstName} ${l.tenant.lastName} · ${l.unit.building.name} ${l.unit.unitNumber}`,
      source: "LEASE_EXPIRY",
      href: `/leases/${l.id}`,
      eventId: null,
    })),
    ...rentPayments.map((p): CalendarItem => ({
      id: `rent-${p.id}`,
      day: dayKey(p.dueDate),
      time: null,
      title: `Rent due · ${formatMoney(Number(p.amount), currency)}`,
      subtitle: `${p.lease.leaseNumber} · ${p.lease.tenant.firstName} ${p.lease.tenant.lastName}`,
      source: "RENT_DUE",
      href: `/leases/${p.lease.id}`,
      eventId: null,
    })),
    ...salePayments.map((p): CalendarItem => ({
      id: `salepay-${p.id}`,
      day: dayKey(p.dueDate),
      time: null,
      title: `${p.label ?? "Sale payment"} · ${formatMoney(Number(p.amount), currency)}`,
      subtitle: `${p.sale.saleNumber} · ${p.sale.buyer.firstName} ${p.sale.buyer.lastName}`,
      source: "SALE_PAYMENT",
      href: `/sales/${p.sale.id}`,
      eventId: null,
    })),
    ...tickets.map((t): CalendarItem => ({
      id: `ticket-${t.id}`,
      day: dayKey(t.scheduledAt!),
      time: null,
      title: `${t.ticketNumber} · ${t.title}`,
      subtitle:
        [t.building?.name, t.unit?.unitNumber].filter(Boolean).join(" · ") ||
        "Maintenance",
      source: "MAINTENANCE",
      href: `/maintenance/${t.id}`,
      eventId: null,
    })),
  ];

  return items.sort((a, b) => {
    if (a.day !== b.day) return a.day.localeCompare(b.day);
    if (a.time === b.time) return a.title.localeCompare(b.title);
    if (a.time === null) return -1;
    if (b.time === null) return 1;
    return a.time.localeCompare(b.time);
  });
}
