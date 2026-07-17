import "server-only";

import { prisma } from "@/lib/db";
import { getMonthlyFlows } from "@/modules/accounting/queries";
import { getReportData } from "@/modules/reports/queries";

/**
 * Read-only, tenant-scoped tools the assistant can call. Every executor
 * takes the caller's companyId from the session — never from the model —
 * and returns compact rows (capped) to keep token usage sane. Write
 * actions are deliberately absent until a confirmation UX exists.
 */

export const TOOL_DEFINITIONS = [
  {
    type: "function" as const,
    function: {
      name: "get_vacant_units",
      description:
        "List units currently available to rent or sell, optionally filtered by building name.",
      parameters: {
        type: "object",
        properties: {
          buildingName: {
            type: "string",
            description: "Optional building name filter (partial match)",
          },
        },
      },
    },
  },
  {
    type: "function" as const,
    function: {
      name: "get_overdue_rent",
      description:
        "List overdue rent installments (pending, past due date) with tenant and lease.",
      parameters: { type: "object", properties: {} },
    },
  },
  {
    type: "function" as const,
    function: {
      name: "get_expiring_leases",
      description: "List active leases expiring within the next N days.",
      parameters: {
        type: "object",
        properties: {
          days: {
            type: "number",
            description: "Window in days (default 90, max 365)",
          },
        },
      },
    },
  },
  {
    type: "function" as const,
    function: {
      name: "get_open_maintenance",
      description:
        "List open maintenance tickets (requested/approved/assigned/in progress), optionally by priority.",
      parameters: {
        type: "object",
        properties: {
          priority: {
            type: "string",
            enum: ["LOW", "MEDIUM", "HIGH", "URGENT"],
          },
        },
      },
    },
  },
  {
    type: "function" as const,
    function: {
      name: "get_agent_performance",
      description:
        "Team performance year-to-date: leads assigned/won, sales count, closed value, commission per member.",
      parameters: { type: "object", properties: {} },
    },
  },
  {
    type: "function" as const,
    function: {
      name: "get_financial_summary",
      description:
        "Cash-basis income, expenses, and net for the last N months (default 6).",
      parameters: {
        type: "object",
        properties: {
          months: { type: "number", description: "1-12, default 6" },
        },
      },
    },
  },
  {
    type: "function" as const,
    function: {
      name: "search_contacts",
      description:
        "Search contacts (buyers, sellers, landlords, tenants) by name, email, or phone.",
      parameters: {
        type: "object",
        properties: {
          query: { type: "string", description: "Search text" },
        },
        required: ["query"],
      },
    },
  },
  {
    type: "function" as const,
    function: {
      name: "get_lead_pipeline",
      description:
        "Open lead pipeline: count per stage plus the most recent open leads.",
      parameters: { type: "object", properties: {} },
    },
  },
];

const MAX_ROWS = 20;

export async function executeTool(
  name: string,
  args: Record<string, unknown>,
  companyId: string,
  currency: string,
): Promise<unknown> {
  switch (name) {
    case "get_vacant_units": {
      const buildingName =
        typeof args.buildingName === "string" ? args.buildingName : undefined;
      const units = await prisma.unit.findMany({
        where: {
          companyId,
          status: "AVAILABLE",
          ...(buildingName
            ? {
                building: {
                  name: { contains: buildingName, mode: "insensitive" },
                },
              }
            : {}),
        },
        include: { building: { select: { name: true } } },
        orderBy: [{ building: { name: "asc" } }, { unitNumber: "asc" }],
        take: MAX_ROWS,
      });
      return units.map((u) => ({
        building: u.building.name,
        unit: u.unitNumber,
        type: u.type,
        bedrooms: u.bedrooms,
        sizeSqm: u.sizeSqm ? Number(u.sizeSqm) : null,
        listing: u.listingType,
        rentPerYear: u.rentPrice ? Number(u.rentPrice) : null,
        salePrice: u.salePrice ? Number(u.salePrice) : null,
      }));
    }

    case "get_overdue_rent": {
      const payments = await prisma.rentPayment.findMany({
        where: {
          companyId,
          status: "PENDING",
          dueDate: { lt: new Date() },
          lease: { status: "ACTIVE" },
        },
        include: {
          lease: {
            select: {
              leaseNumber: true,
              tenant: {
                select: { firstName: true, lastName: true, phone: true },
              },
              unit: {
                select: {
                  unitNumber: true,
                  building: { select: { name: true } },
                },
              },
            },
          },
        },
        orderBy: { dueDate: "asc" },
        take: MAX_ROWS,
      });
      return payments.map((p) => ({
        lease: p.lease.leaseNumber,
        tenant: `${p.lease.tenant.firstName} ${p.lease.tenant.lastName}`,
        tenantPhone: p.lease.tenant.phone,
        unit: `${p.lease.unit.building.name} ${p.lease.unit.unitNumber}`,
        installment: p.sequence,
        dueDate: p.dueDate.toISOString().slice(0, 10),
        amount: Number(p.amount),
        currency,
      }));
    }

    case "get_expiring_leases": {
      const days = Math.min(
        365,
        Math.max(1, typeof args.days === "number" ? args.days : 90),
      );
      const now = new Date();
      const leases = await prisma.lease.findMany({
        where: {
          companyId,
          status: "ACTIVE",
          endDate: {
            gte: now,
            lte: new Date(now.getTime() + days * 24 * 60 * 60 * 1000),
          },
        },
        include: {
          tenant: { select: { firstName: true, lastName: true } },
          unit: {
            select: { unitNumber: true, building: { select: { name: true } } },
          },
          renewedTo: { select: { leaseNumber: true } },
        },
        orderBy: { endDate: "asc" },
        take: MAX_ROWS,
      });
      return leases.map((l) => ({
        lease: l.leaseNumber,
        tenant: `${l.tenant.firstName} ${l.tenant.lastName}`,
        unit: `${l.unit.building.name} ${l.unit.unitNumber}`,
        endDate: l.endDate.toISOString().slice(0, 10),
        annualRent: Number(l.rentAmount),
        currency,
        renewalDraft: l.renewedTo?.leaseNumber ?? null,
      }));
    }

    case "get_open_maintenance": {
      const priority =
        typeof args.priority === "string" &&
        ["LOW", "MEDIUM", "HIGH", "URGENT"].includes(args.priority)
          ? (args.priority as "LOW" | "MEDIUM" | "HIGH" | "URGENT")
          : undefined;
      const tickets = await prisma.maintenanceTicket.findMany({
        where: {
          companyId,
          status: { in: ["REQUESTED", "APPROVED", "ASSIGNED", "IN_PROGRESS"] },
          ...(priority ? { priority } : {}),
        },
        include: {
          building: { select: { name: true } },
          unit: { select: { unitNumber: true } },
          assignee: { select: { name: true } },
          vendor: { select: { name: true } },
        },
        orderBy: [{ priority: "desc" }, { createdAt: "asc" }],
        take: MAX_ROWS,
      });
      return tickets.map((t) => ({
        ticket: t.ticketNumber,
        title: t.title,
        status: t.status,
        priority: t.priority,
        location: [t.building?.name, t.unit?.unitNumber]
          .filter(Boolean)
          .join(" "),
        assignedTo: t.assignee?.name ?? t.vendor?.name ?? null,
        createdAt: t.createdAt.toISOString().slice(0, 10),
      }));
    }

    case "get_agent_performance": {
      const yearStart = new Date(Date.UTC(new Date().getFullYear(), 0, 1));
      const report = await getReportData("agents", companyId, currency, {
        from: yearStart,
      });
      return report.rows.slice(0, MAX_ROWS);
    }

    case "get_financial_summary": {
      const months = Math.min(
        12,
        Math.max(1, typeof args.months === "number" ? args.months : 6),
      );
      const flows = await getMonthlyFlows(companyId, months);
      return { currency, months: flows };
    }

    case "search_contacts": {
      const query = typeof args.query === "string" ? args.query : "";
      if (!query) return [];
      const contacts = await prisma.contact.findMany({
        where: {
          companyId,
          status: "ACTIVE",
          OR: [
            { firstName: { contains: query, mode: "insensitive" } },
            { lastName: { contains: query, mode: "insensitive" } },
            { email: { contains: query, mode: "insensitive" } },
            { phone: { contains: query } },
            { organization: { contains: query, mode: "insensitive" } },
          ],
        },
        orderBy: { updatedAt: "desc" },
        take: MAX_ROWS,
      });
      return contacts.map((c) => ({
        name: `${c.firstName} ${c.lastName}`,
        types: c.types,
        email: c.email,
        phone: c.phone,
        city: c.city,
      }));
    }

    case "get_lead_pipeline": {
      const [stages, recent] = await Promise.all([
        prisma.lead.groupBy({
          by: ["stage"],
          where: { companyId },
          _count: true,
        }),
        prisma.lead.findMany({
          where: {
            companyId,
            stage: {
              in: ["NEW", "CONTACTED", "QUALIFIED", "VIEWING", "NEGOTIATION"],
            },
          },
          include: {
            contact: { select: { firstName: true, lastName: true } },
            assignedTo: { select: { name: true } },
          },
          orderBy: { stageChangedAt: "desc" },
          take: 10,
        }),
      ]);
      return {
        stageCounts: Object.fromEntries(
          stages.map((s) => [s.stage, s._count]),
        ),
        recentOpenLeads: recent.map((l) => ({
          title: l.title,
          stage: l.stage,
          contact: `${l.contact.firstName} ${l.contact.lastName}`,
          assignedTo: l.assignedTo?.name ?? null,
          budgetMax: l.budgetMax ? Number(l.budgetMax) : null,
        })),
      };
    }

    default:
      return { error: `Unknown tool: ${name}` };
  }
}
