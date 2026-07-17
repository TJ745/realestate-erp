import "server-only";

import { prisma } from "@/lib/db";

/**
 * Staff-facing rosters: who are our tenants / owners across the whole
 * company, with the money and activity that matters at a glance. Rows
 * link to the contact hub (timeline, leases, documents).
 */

const OPEN_TICKET_STATUSES = [
  "REQUESTED",
  "APPROVED",
  "ASSIGNED",
  "IN_PROGRESS",
] as const;

export type TenantRosterRow = {
  contactId: string;
  name: string;
  email: string | null;
  phone: string | null;
  activeLeases: { leaseId: string; unitLabel: string; endDate: string }[];
  outstanding: number;
  overdueAmount: number;
  overdueCount: number;
  openRequests: number;
  hasPortal: boolean;
};

export async function getTenantRoster(
  companyId: string,
  search?: string,
): Promise<{ rows: TenantRosterRow[]; totals: { overdue: number } }> {
  const now = new Date();
  const contacts = await prisma.contact.findMany({
    where: {
      companyId,
      status: "ACTIVE",
      OR: [{ types: { has: "TENANT" } }, { leases: { some: {} } }],
      ...(search
        ? {
            AND: [
              {
                OR: [
                  { firstName: { contains: search, mode: "insensitive" } },
                  { lastName: { contains: search, mode: "insensitive" } },
                  { email: { contains: search, mode: "insensitive" } },
                  { phone: { contains: search } },
                ],
              },
            ],
          }
        : {}),
    },
    include: {
      leases: {
        include: {
          unit: {
            select: { unitNumber: true, building: { select: { name: true } } },
          },
          payments: {
            where: { status: "PENDING" },
            select: { amount: true, dueDate: true },
          },
        },
      },
      _count: {
        select: {
          maintenanceTickets: {
            where: { status: { in: [...OPEN_TICKET_STATUSES] } },
          },
          portalMemberships: true,
        },
      },
    },
    orderBy: [{ firstName: "asc" }, { lastName: "asc" }],
    take: 200,
  });

  const rows: TenantRosterRow[] = contacts.map((contact) => {
    const pending = contact.leases.flatMap((lease) =>
      lease.status === "ACTIVE" ? lease.payments : [],
    );
    const overdue = pending.filter((p) => p.dueDate < now);
    return {
      contactId: contact.id,
      name: `${contact.firstName} ${contact.lastName}`,
      email: contact.email,
      phone: contact.phone,
      activeLeases: contact.leases
        .filter((lease) => lease.status === "ACTIVE")
        .map((lease) => ({
          leaseId: lease.id,
          unitLabel: `${lease.unit.building.name} · ${lease.unit.unitNumber}`,
          endDate: lease.endDate.toISOString(),
        })),
      outstanding: pending.reduce((sum, p) => sum + Number(p.amount), 0),
      overdueAmount: overdue.reduce((sum, p) => sum + Number(p.amount), 0),
      overdueCount: overdue.length,
      openRequests: contact._count.maintenanceTickets,
      hasPortal: contact._count.portalMemberships > 0,
    };
  });

  return {
    rows,
    totals: {
      overdue: rows.reduce((sum, row) => sum + row.overdueAmount, 0),
    },
  };
}

export type OwnerRosterRow = {
  contactId: string;
  name: string;
  email: string | null;
  phone: string | null;
  unitCount: number;
  buildingCount: number;
  occupancyPct: number | null;
  rentCollectedYtd: number;
  openTickets: number;
  hasPortal: boolean;
};

export async function getOwnerRoster(
  companyId: string,
  search?: string,
): Promise<{
  rows: OwnerRosterRow[];
  totals: { units: number; rentYtd: number };
}> {
  const yearStart = new Date(Date.UTC(new Date().getFullYear(), 0, 1));
  const [contacts, paidYtd, openTickets] = await Promise.all([
    prisma.contact.findMany({
      where: {
        companyId,
        status: "ACTIVE",
        OR: [
          { ownedUnits: { some: {} } },
          { ownedBuildings: { some: {} } },
        ],
        ...(search
          ? {
              AND: [
                {
                  OR: [
                    { firstName: { contains: search, mode: "insensitive" } },
                    { lastName: { contains: search, mode: "insensitive" } },
                    { email: { contains: search, mode: "insensitive" } },
                    { phone: { contains: search } },
                  ],
                },
              ],
            }
          : {}),
      },
      include: {
        ownedUnits: { select: { status: true } },
        _count: {
          select: { ownedBuildings: true, portalMemberships: true },
        },
      },
      orderBy: [{ firstName: "asc" }, { lastName: "asc" }],
      take: 200,
    }),
    prisma.rentPayment.findMany({
      where: {
        companyId,
        status: "PAID",
        paidAt: { gte: yearStart },
        lease: { unit: { ownerId: { not: null } } },
      },
      select: {
        amount: true,
        lease: { select: { unit: { select: { ownerId: true } } } },
      },
    }),
    prisma.maintenanceTicket.findMany({
      where: {
        companyId,
        status: { in: [...OPEN_TICKET_STATUSES] },
        OR: [
          { unit: { ownerId: { not: null } } },
          { building: { ownerId: { not: null } } },
        ],
      },
      select: {
        unit: { select: { ownerId: true } },
        building: { select: { ownerId: true } },
      },
    }),
  ]);

  const rentByOwner = new Map<string, number>();
  for (const payment of paidYtd) {
    const ownerId = payment.lease.unit.ownerId;
    if (!ownerId) continue;
    rentByOwner.set(
      ownerId,
      (rentByOwner.get(ownerId) ?? 0) + Number(payment.amount),
    );
  }
  const ticketsByOwner = new Map<string, number>();
  for (const ticket of openTickets) {
    const ownerId = ticket.unit?.ownerId ?? ticket.building?.ownerId;
    if (!ownerId) continue;
    ticketsByOwner.set(ownerId, (ticketsByOwner.get(ownerId) ?? 0) + 1);
  }

  const rows: OwnerRosterRow[] = contacts.map((contact) => {
    const occupied = contact.ownedUnits.filter(
      (u) => u.status === "OCCUPIED",
    ).length;
    return {
      contactId: contact.id,
      name: `${contact.firstName} ${contact.lastName}`,
      email: contact.email,
      phone: contact.phone,
      unitCount: contact.ownedUnits.length,
      buildingCount: contact._count.ownedBuildings,
      occupancyPct:
        contact.ownedUnits.length > 0
          ? Math.round((occupied / contact.ownedUnits.length) * 100)
          : null,
      rentCollectedYtd: rentByOwner.get(contact.id) ?? 0,
      openTickets: ticketsByOwner.get(contact.id) ?? 0,
      hasPortal: contact._count.portalMemberships > 0,
    };
  });

  return {
    rows,
    totals: {
      units: rows.reduce((sum, row) => sum + row.unitCount, 0),
      rentYtd: rows.reduce((sum, row) => sum + row.rentCollectedYtd, 0),
    },
  };
}
