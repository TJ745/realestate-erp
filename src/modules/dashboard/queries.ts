import "server-only";

import { prisma } from "@/lib/db";
import { getMonthlyFlows } from "@/modules/accounting/queries";
import { getReportData } from "@/modules/reports/queries";

const OPEN_TICKET_STATUSES = [
  "REQUESTED",
  "APPROVED",
  "ASSIGNED",
  "IN_PROGRESS",
] as const;

const OPEN_LEAD_STAGES = [
  "NEW",
  "CONTACTED",
  "QUALIFIED",
  "VIEWING",
  "NEGOTIATION",
] as const;

export type DashboardData = {
  kpis: {
    revenueThisMonth: number;
    /** Month-over-month income growth in %, null when last month was 0. */
    growthPct: number | null;
    rentCollectedThisMonth: number;
    occupancyPct: number | null;
    vacantUnits: number;
    expiringLeases: number;
    openMaintenance: number;
    activeLeads: number;
    salesCompletedYtd: number;
  };
  /** 12 months, oldest first: label "Jul 25", income, expenses. */
  cashFlow: { month: string; income: number; expenses: number }[];
  /** Top buildings by unit count: name, occupancy %, occupied/total. */
  occupancy: { building: string; pct: number; occupied: number; units: number }[];
  /** Open pipeline stage counts in order. */
  pipeline: { stage: string; count: number }[];
  /** Top 5 members by closed value (year to date). */
  agents: {
    agent: string;
    leads: number;
    won: number;
    deals: number;
    closedValue: number;
    commission: number;
  }[];
};

export type RecentActivityItem = {
  id: string;
  description: string;
  userName: string | null;
  createdAt: string;
};

export async function getRecentActivity(
  companyId: string,
  limit = 8,
): Promise<RecentActivityItem[]> {
  const rows = await prisma.activityLog.findMany({
    where: { companyId },
    include: { user: { select: { name: true } } },
    orderBy: { createdAt: "desc" },
    take: limit,
  });
  return rows.map((row) => ({
    id: row.id,
    description: row.description,
    userName: row.user?.name ?? null,
    createdAt: row.createdAt.toISOString(),
  }));
}

function monthLabel(key: string): string {
  const [year, month] = key.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, 1)).toLocaleDateString("en", {
    month: "short",
    year: "2-digit",
    timeZone: "UTC",
  });
}

export async function getDashboardData(
  companyId: string,
  currency: string,
): Promise<DashboardData> {
  const now = new Date();
  const monthStart = new Date(Date.UTC(now.getFullYear(), now.getMonth(), 1));
  const yearStart = new Date(Date.UTC(now.getFullYear(), 0, 1));
  const expiryEdge = new Date(now.getTime() + 90 * 24 * 60 * 60 * 1000);

  const [
    flows,
    rentThisMonth,
    unitsByStatus,
    expiringLeases,
    openMaintenance,
    activeLeads,
    salesYtd,
    leadStages,
    occupancyReport,
    agentsReport,
  ] = await Promise.all([
    getMonthlyFlows(companyId, 12),
    prisma.rentPayment.aggregate({
      where: { companyId, status: "PAID", paidAt: { gte: monthStart } },
      _sum: { amount: true },
    }),
    prisma.unit.groupBy({
      by: ["status"],
      where: { companyId },
      _count: true,
    }),
    prisma.lease.count({
      where: {
        companyId,
        status: "ACTIVE",
        endDate: { gte: now, lte: expiryEdge },
      },
    }),
    prisma.maintenanceTicket.count({
      where: { companyId, status: { in: [...OPEN_TICKET_STATUSES] } },
    }),
    prisma.lead.count({
      where: { companyId, stage: { in: [...OPEN_LEAD_STAGES] } },
    }),
    prisma.sale.aggregate({
      where: {
        companyId,
        status: "COMPLETED",
        completionDate: { gte: yearStart },
      },
      _sum: { agreedPrice: true },
    }),
    prisma.lead.groupBy({
      by: ["stage"],
      where: { companyId, stage: { in: [...OPEN_LEAD_STAGES] } },
      _count: true,
    }),
    getReportData("occupancy", companyId, currency, {}),
    getReportData("agents", companyId, currency, { from: yearStart }),
  ]);

  const current = flows[flows.length - 1];
  const previous = flows[flows.length - 2];
  const growthPct =
    previous && previous.income > 0
      ? Math.round(((current.income - previous.income) / previous.income) * 100)
      : null;

  const unitCount = (status?: string) =>
    unitsByStatus
      .filter((u) => status === undefined || u.status === status)
      .reduce((sum, u) => sum + u._count, 0);
  const totalUnits = unitCount();
  const occupied = unitCount("OCCUPIED");

  return {
    kpis: {
      revenueThisMonth: current?.income ?? 0,
      growthPct,
      rentCollectedThisMonth: Number(rentThisMonth._sum.amount ?? 0),
      occupancyPct:
        totalUnits > 0 ? Math.round((occupied / totalUnits) * 100) : null,
      vacantUnits: unitCount("AVAILABLE"),
      expiringLeases,
      openMaintenance,
      activeLeads,
      salesCompletedYtd: Number(salesYtd._sum.agreedPrice ?? 0),
    },
    cashFlow: flows.map((f) => ({
      month: monthLabel(f.month),
      income: f.income,
      expenses: f.expenses,
    })),
    occupancy: occupancyReport.rows
      .map((row) => ({
        building: String(row.building),
        pct: Number(row.occupancy ?? 0),
        occupied: Number(row.occupied ?? 0),
        units: Number(row.units ?? 0),
      }))
      .sort((a, b) => b.units - a.units)
      .slice(0, 8),
    pipeline: OPEN_LEAD_STAGES.map((stage) => ({
      stage: stage.charAt(0) + stage.slice(1).toLowerCase(),
      count: leadStages.find((s) => s.stage === stage)?._count ?? 0,
    })),
    agents: agentsReport.rows.slice(0, 5).map((row) => ({
      agent: String(row.agent),
      leads: Number(row.leads ?? 0),
      won: Number(row.won ?? 0),
      deals: Number(row.deals ?? 0),
      closedValue: Number(row.closedValue ?? 0),
      commission: Number(row.commission ?? 0),
    })),
  };
}
