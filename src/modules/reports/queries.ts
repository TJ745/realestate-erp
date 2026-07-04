import "server-only";

import { prisma } from "@/lib/db";
import { getExpenseRows, getIncomeRows, getMonthlyFlows } from "@/modules/accounting/queries";

/**
 * One definition per report feeds both the on-screen table and the CSV
 * export, so the two can never disagree. Values stay raw here; the page
 * formats money/percent, the CSV keeps numbers machine-readable.
 */

export type ReportColumn = {
  key: string;
  label: string;
  kind: "text" | "number" | "money" | "percent" | "date";
};

export type ReportData = {
  columns: ReportColumn[];
  rows: Record<string, string | number | null>[];
  /** Headline figures shown above the table (already formatted). */
  summary: string[];
};

export type ReportParams = { from?: Date; to?: Date };

export const REPORTS = {
  "profit-loss": {
    title: "Profit & Loss",
    description: "Monthly income, expenses, and net cash flow (last 12 months).",
    ranged: false,
  },
  revenue: {
    title: "Revenue",
    description: "Every collected payment — rent, sales, and invoices.",
    ranged: true,
  },
  occupancy: {
    title: "Occupancy",
    description: "Unit status and occupancy rate per building.",
    ranged: false,
  },
  sales: {
    title: "Sales & commission",
    description: "Deals in the period with prices and commission.",
    ranged: true,
  },
  agents: {
    title: "Agent performance",
    description: "Leads, conversions, sales value, and commission per member.",
    ranged: true,
  },
  expenses: {
    title: "Expenses",
    description: "Operating spend incl. maintenance costs, by category.",
    ranged: true,
  },
} as const satisfies Record<
  string,
  { title: string; description: string; ranged: boolean }
>;

export type ReportId = keyof typeof REPORTS;

export function isReportId(value: string): value is ReportId {
  return value in REPORTS;
}

function money(value: number, currency: string): string {
  return new Intl.NumberFormat("en", {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(value);
}

function inRange(date: Date, params: ReportParams): boolean {
  if (params.from && date < params.from) return false;
  if (params.to && date > params.to) return false;
  return true;
}

export async function getReportData(
  report: ReportId,
  companyId: string,
  currency: string,
  params: ReportParams,
): Promise<ReportData> {
  switch (report) {
    case "profit-loss": {
      const flows = await getMonthlyFlows(companyId, 12);
      const totalNet = flows.reduce((sum, f) => sum + f.net, 0);
      return {
        columns: [
          { key: "month", label: "Month", kind: "text" },
          { key: "income", label: "Income", kind: "money" },
          { key: "expenses", label: "Expenses", kind: "money" },
          { key: "net", label: "Net", kind: "money" },
        ],
        rows: [...flows].reverse().map((f) => ({ ...f })),
        summary: [`12-month net: ${money(totalNet, currency)}`],
      };
    }

    case "revenue": {
      const rows = await getIncomeRows(companyId, params);
      const total = rows.reduce((sum, r) => sum + r.amount, 0);
      return {
        columns: [
          { key: "date", label: "Date", kind: "date" },
          { key: "source", label: "Source", kind: "text" },
          { key: "description", label: "Description", kind: "text" },
          { key: "counterparty", label: "From", kind: "text" },
          { key: "reference", label: "Reference", kind: "text" },
          { key: "amount", label: "Amount", kind: "money" },
        ],
        rows: rows.map((r) => ({
          date: r.paidAt.slice(0, 10),
          source: r.source,
          description: r.description,
          counterparty: r.counterparty,
          reference: r.reference,
          amount: r.amount,
        })),
        summary: [
          `${rows.length} receipts`,
          `Total collected: ${money(total, currency)}`,
        ],
      };
    }

    case "occupancy": {
      const [buildings, unitsByStatus] = await Promise.all([
        prisma.building.findMany({
          where: { companyId },
          select: { id: true, name: true },
          orderBy: { name: "asc" },
        }),
        prisma.unit.groupBy({
          by: ["buildingId", "status"],
          where: { companyId },
          _count: true,
        }),
      ]);
      const count = (buildingId: string, status?: string) =>
        unitsByStatus
          .filter(
            (u) =>
              u.buildingId === buildingId &&
              (status === undefined || u.status === status),
          )
          .reduce((sum, u) => sum + u._count, 0);
      const rows = buildings.map((b) => {
        const total = count(b.id);
        const occupied = count(b.id, "OCCUPIED");
        return {
          building: b.name,
          units: total,
          occupied,
          reserved: count(b.id, "RESERVED"),
          available: count(b.id, "AVAILABLE"),
          maintenance: count(b.id, "MAINTENANCE"),
          offline: count(b.id, "OFFLINE"),
          occupancy: total > 0 ? Math.round((occupied / total) * 100) : 0,
        };
      });
      const totalUnits = rows.reduce((sum, r) => sum + r.units, 0);
      const totalOccupied = rows.reduce((sum, r) => sum + r.occupied, 0);
      return {
        columns: [
          { key: "building", label: "Building", kind: "text" },
          { key: "units", label: "Units", kind: "number" },
          { key: "occupied", label: "Occupied", kind: "number" },
          { key: "reserved", label: "Reserved", kind: "number" },
          { key: "available", label: "Available", kind: "number" },
          { key: "maintenance", label: "Maintenance", kind: "number" },
          { key: "offline", label: "Offline", kind: "number" },
          { key: "occupancy", label: "Occupancy", kind: "percent" },
        ],
        rows,
        summary: [
          `${totalUnits} units across ${rows.length} buildings`,
          `Portfolio occupancy: ${totalUnits > 0 ? Math.round((totalOccupied / totalUnits) * 100) : 0}%`,
        ],
      };
    }

    case "sales": {
      const sales = await prisma.sale.findMany({
        where: {
          companyId,
          ...(params.from || params.to
            ? {
                createdAt: {
                  ...(params.from ? { gte: params.from } : {}),
                  ...(params.to ? { lte: params.to } : {}),
                },
              }
            : {}),
        },
        include: {
          buyer: { select: { firstName: true, lastName: true } },
          unit: {
            select: { unitNumber: true, building: { select: { name: true } } },
          },
          agent: { select: { name: true } },
        },
        orderBy: { createdAt: "desc" },
        take: 1000,
      });
      const completedValue = sales
        .filter((s) => s.status === "COMPLETED")
        .reduce((sum, s) => sum + Number(s.agreedPrice ?? 0), 0);
      const commission = sales
        .filter((s) => s.status === "AGREED" || s.status === "COMPLETED")
        .reduce((sum, s) => sum + Number(s.commissionAmount ?? 0), 0);
      return {
        columns: [
          { key: "saleNumber", label: "Sale #", kind: "text" },
          { key: "buyer", label: "Buyer", kind: "text" },
          { key: "unit", label: "Unit", kind: "text" },
          { key: "agent", label: "Agent", kind: "text" },
          { key: "status", label: "Status", kind: "text" },
          { key: "offerPrice", label: "Offer", kind: "money" },
          { key: "agreedPrice", label: "Agreed", kind: "money" },
          { key: "commission", label: "Commission", kind: "money" },
          { key: "created", label: "Created", kind: "date" },
        ],
        rows: sales.map((s) => ({
          saleNumber: s.saleNumber,
          buyer: `${s.buyer.firstName} ${s.buyer.lastName}`,
          unit: `${s.unit.building.name} · ${s.unit.unitNumber}`,
          agent: s.agent?.name ?? null,
          status: s.status,
          offerPrice: Number(s.offerPrice),
          agreedPrice: s.agreedPrice ? Number(s.agreedPrice) : null,
          commission: s.commissionAmount ? Number(s.commissionAmount) : null,
          created: s.createdAt.toISOString().slice(0, 10),
        })),
        summary: [
          `${sales.length} deals`,
          `Completed value: ${money(completedValue, currency)}`,
          `Commission (agreed + completed): ${money(commission, currency)}`,
        ],
      };
    }

    case "agents": {
      const [members, leads, sales] = await Promise.all([
        prisma.membership.findMany({
          where: { companyId, status: "ACTIVE" },
          select: { user: { select: { id: true, name: true } } },
        }),
        prisma.lead.findMany({
          where: { companyId, assignedToId: { not: null } },
          select: {
            assignedToId: true,
            stage: true,
            createdAt: true,
            stageChangedAt: true,
          },
        }),
        prisma.sale.findMany({
          where: { companyId, agentId: { not: null } },
          select: {
            agentId: true,
            status: true,
            agreedPrice: true,
            commissionAmount: true,
            createdAt: true,
          },
        }),
      ]);
      const rows = members.map(({ user }) => {
        const myLeads = leads.filter(
          (l) => l.assignedToId === user.id && inRange(l.createdAt, params),
        );
        const wonLeads = leads.filter(
          (l) =>
            l.assignedToId === user.id &&
            l.stage === "WON" &&
            inRange(l.stageChangedAt, params),
        );
        const mySales = sales.filter(
          (s) => s.agentId === user.id && inRange(s.createdAt, params),
        );
        const closed = mySales.filter(
          (s) => s.status === "AGREED" || s.status === "COMPLETED",
        );
        return {
          agent: user.name,
          leads: myLeads.length,
          won: wonLeads.length,
          deals: mySales.length,
          closedValue: closed.reduce(
            (sum, s) => sum + Number(s.agreedPrice ?? 0),
            0,
          ),
          commission: closed.reduce(
            (sum, s) => sum + Number(s.commissionAmount ?? 0),
            0,
          ),
        };
      });
      rows.sort((a, b) => b.closedValue - a.closedValue || b.won - a.won);
      return {
        columns: [
          { key: "agent", label: "Agent", kind: "text" },
          { key: "leads", label: "Leads assigned", kind: "number" },
          { key: "won", label: "Leads won", kind: "number" },
          { key: "deals", label: "Sales", kind: "number" },
          { key: "closedValue", label: "Closed value", kind: "money" },
          { key: "commission", label: "Commission", kind: "money" },
        ],
        rows,
        summary: [`${rows.length} team members, ranked by closed value`],
      };
    }

    case "expenses": {
      const all = await getExpenseRows(companyId);
      const rows = all.filter((e) => inRange(new Date(e.expenseDate), params));
      const paidTotal = rows
        .filter((e) => e.status === "PAID")
        .reduce((sum, e) => sum + e.amount, 0);
      const byCategory = new Map<string, number>();
      for (const e of rows) {
        if (e.status !== "PAID") continue;
        byCategory.set(e.category, (byCategory.get(e.category) ?? 0) + e.amount);
      }
      const topCategory = [...byCategory.entries()].sort(
        (a, b) => b[1] - a[1],
      )[0];
      return {
        columns: [
          { key: "date", label: "Date", kind: "date" },
          { key: "category", label: "Category", kind: "text" },
          { key: "description", label: "Description", kind: "text" },
          { key: "vendor", label: "Vendor", kind: "text" },
          { key: "building", label: "Building", kind: "text" },
          { key: "status", label: "Status", kind: "text" },
          { key: "amount", label: "Amount", kind: "money" },
        ],
        rows: rows.map((e) => ({
          date: e.expenseDate.slice(0, 10),
          category: e.category,
          description: e.description,
          vendor: e.vendorName,
          building: e.buildingName,
          status: e.status,
          amount: e.amount,
        })),
        summary: [
          `${rows.length} expenses`,
          `Paid total: ${money(paidTotal, currency)}`,
          ...(topCategory
            ? [
                `Largest category: ${topCategory[0]} (${money(topCategory[1], currency)})`,
              ]
            : []),
        ],
      };
    }
  }
}
