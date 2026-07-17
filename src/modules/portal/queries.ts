import "server-only";

import { prisma } from "@/lib/db";

/**
 * Portal data is scoped to the member's OWN records via the membership's
 * contactId/vendorId — never by permission alone. One contact can be both
 * tenant and owner; the page renders every section that has data.
 */

export type PortalLease = {
  id: string;
  leaseNumber: string;
  status: string;
  unitLabel: string;
  startDate: string;
  endDate: string;
  rentAmount: number;
  payments: {
    id: string;
    sequence: number;
    dueDate: string;
    amount: number;
    status: string;
    isOverdue: boolean;
  }[];
};

export type PortalTicket = {
  id: string;
  ticketNumber: string;
  title: string;
  status: string;
  priority: string;
  locationLabel: string;
  createdAt: string;
  completionNotes: string | null;
};

export type PortalDocument = {
  id: string;
  name: string;
  category: string;
  fileUrl: string;
  expiryDate: string | null;
};

export type OwnerUnit = {
  id: string;
  label: string;
  status: string;
  rentPrice: number | null;
};

export async function getTenantData(companyId: string, contactId: string) {
  const now = new Date();
  const [leases, tickets] = await Promise.all([
    prisma.lease.findMany({
      where: { companyId, tenantId: contactId },
      include: {
        unit: {
          select: { unitNumber: true, building: { select: { name: true } } },
        },
        payments: { orderBy: { sequence: "asc" } },
      },
      orderBy: { startDate: "desc" },
      take: 10,
    }),
    prisma.maintenanceTicket.findMany({
      where: { companyId, tenantContactId: contactId },
      include: {
        building: { select: { name: true } },
        unit: { select: { unitNumber: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 20,
    }),
  ]);

  const leaseDtos: PortalLease[] = leases.map((lease) => ({
    id: lease.id,
    leaseNumber: lease.leaseNumber,
    status: lease.status,
    unitLabel: `${lease.unit.building.name} · ${lease.unit.unitNumber}`,
    startDate: lease.startDate.toISOString(),
    endDate: lease.endDate.toISOString(),
    rentAmount: Number(lease.rentAmount),
    payments: lease.payments.map((p) => ({
      id: p.id,
      sequence: p.sequence,
      dueDate: p.dueDate.toISOString(),
      amount: Number(p.amount),
      status: p.status,
      isOverdue: p.status === "PENDING" && p.dueDate < now,
    })),
  }));

  const ticketDtos: PortalTicket[] = tickets.map((t) => ({
    id: t.id,
    ticketNumber: t.ticketNumber,
    title: t.title,
    status: t.status,
    priority: t.priority,
    locationLabel: [t.building?.name, t.unit?.unitNumber]
      .filter(Boolean)
      .join(" · "),
    createdAt: t.createdAt.toISOString(),
    completionNotes: t.completionNotes,
  }));

  return { leases: leaseDtos, tickets: ticketDtos };
}

export async function getOwnerData(companyId: string, contactId: string) {
  const yearStart = new Date(Date.UTC(new Date().getFullYear(), 0, 1));
  const [units, rentAgg, tickets] = await Promise.all([
    prisma.unit.findMany({
      where: { companyId, ownerId: contactId },
      include: { building: { select: { name: true } } },
      orderBy: [{ building: { name: "asc" } }, { unitNumber: "asc" }],
      take: 50,
    }),
    prisma.rentPayment.aggregate({
      where: {
        companyId,
        status: "PAID",
        paidAt: { gte: yearStart },
        lease: { unit: { ownerId: contactId } },
      },
      _sum: { amount: true },
      _count: true,
    }),
    prisma.maintenanceTicket.findMany({
      where: {
        companyId,
        status: { notIn: ["CLOSED", "REJECTED", "CANCELLED"] },
        OR: [
          { unit: { ownerId: contactId } },
          { building: { ownerId: contactId } },
        ],
      },
      include: {
        building: { select: { name: true } },
        unit: { select: { unitNumber: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 20,
    }),
  ]);

  const unitDtos: OwnerUnit[] = units.map((u) => ({
    id: u.id,
    label: `${u.building.name} · ${u.unitNumber}`,
    status: u.status,
    rentPrice: u.rentPrice ? Number(u.rentPrice) : null,
  }));
  const occupied = units.filter((u) => u.status === "OCCUPIED").length;

  return {
    units: unitDtos,
    occupancyPct:
      units.length > 0 ? Math.round((occupied / units.length) * 100) : null,
    rentCollectedYtd: Number(rentAgg._sum.amount ?? 0),
    rentPaymentsYtd: rentAgg._count,
    tickets: tickets.map(
      (t): PortalTicket => ({
        id: t.id,
        ticketNumber: t.ticketNumber,
        title: t.title,
        status: t.status,
        priority: t.priority,
        locationLabel: [t.building?.name, t.unit?.unitNumber]
          .filter(Boolean)
          .join(" · "),
        createdAt: t.createdAt.toISOString(),
        completionNotes: t.completionNotes,
      }),
    ),
  };
}

export async function getVendorData(companyId: string, vendorId: string) {
  const tickets = await prisma.maintenanceTicket.findMany({
    where: { companyId, vendorId },
    include: {
      building: { select: { name: true } },
      unit: { select: { unitNumber: true } },
    },
    orderBy: { createdAt: "desc" },
    take: 50,
  });
  const ratings = tickets
    .map((t) => t.vendorRating)
    .filter((r): r is number => r !== null);

  return {
    tickets: tickets.map(
      (t): PortalTicket => ({
        id: t.id,
        ticketNumber: t.ticketNumber,
        title: t.title,
        status: t.status,
        priority: t.priority,
        locationLabel: [t.building?.name, t.unit?.unitNumber]
          .filter(Boolean)
          .join(" · "),
        createdAt: t.createdAt.toISOString(),
        completionNotes: t.completionNotes,
      }),
    ),
    avgRating:
      ratings.length > 0
        ? Math.round(
            (ratings.reduce((sum, r) => sum + r, 0) / ratings.length) * 10,
          ) / 10
        : null,
  };
}

export async function getPortalDocuments(
  companyId: string,
  contactId: string,
  leaseIds: string[],
): Promise<PortalDocument[]> {
  const documents = await prisma.document.findMany({
    where: {
      companyId,
      OR: [
        { linkedType: "CONTACT", linkedId: contactId },
        ...(leaseIds.length > 0
          ? [{ linkedType: "LEASE" as const, linkedId: { in: leaseIds } }]
          : []),
      ],
    },
    orderBy: { createdAt: "desc" },
    take: 30,
  });
  return documents.map((d) => ({
    id: d.id,
    name: d.name,
    category: d.category,
    fileUrl: d.fileUrl,
    expiryDate: d.expiryDate?.toISOString() ?? null,
  }));
}
