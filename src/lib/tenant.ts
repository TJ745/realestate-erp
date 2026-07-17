import "server-only";

import { prisma } from "@/lib/db";

/**
 * Prisma model names that are tenant-scoped (carry a companyId column).
 * Every new tenant-scoped model MUST be added here — `tenantDb` uses it
 * to enforce company isolation on every query. Global models (User,
 * Session, Company itself, FeatureFlag, ...) are intentionally absent.
 */
const TENANT_MODELS = new Set([
  "Branch",
  "Role",
  "Membership",
  "Invitation",
  "AuditLog",
  "ActivityLog",
  "Notification",
  "CompanyFeatureFlag",
  "Contact",
  "Lead",
  "Activity",
  "Portfolio",
  "Building",
  "Floor",
  "Unit",
  "Lease",
  "RentPayment",
  "Sale",
  "SalePayment",
  "Vendor",
  "MaintenanceTicket",
  "TicketUpdate",
  "Expense",
  "Invoice",
  "Department",
  "Employee",
  "LeaveRequest",
  "AttendanceRecord",
  "Document",
  "CalendarEvent",
  "AutomationRule",
  "AutomationRun",
  "PropertyInquiry",
]);

export class TenantIsolationError extends Error {
  constructor(model: string) {
    super(`Cross-tenant access blocked for model "${model}".`);
    this.name = "TenantIsolationError";
  }
}

const WHERE_SCOPED_OPS = new Set([
  "findMany",
  "findFirst",
  "findFirstOrThrow",
  "count",
  "aggregate",
  "groupBy",
  "updateMany",
  "deleteMany",
]);

const UNIQUE_OPS = new Set([
  "findUnique",
  "findUniqueOrThrow",
  "update",
  "delete",
  "upsert",
]);

function camelize(model: string) {
  return model.charAt(0).toLowerCase() + model.slice(1);
}

/**
 * Unique-where inputs may use compound selectors (e.g.
 * `{ companyId_email: { companyId, email } }`) which aren't valid in a
 * findFirst filter — flatten them into plain field equality checks.
 */
function uniqueWhereToFilter(where: object): Record<string, unknown> {
  const filter: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(where)) {
    if (
      key.includes("_") &&
      value !== null &&
      typeof value === "object" &&
      !Array.isArray(value)
    ) {
      Object.assign(filter, value);
    } else {
      filter[key] = value;
    }
  }
  return filter;
}

/**
 * Returns a Prisma client hard-scoped to one company. For tenant models it
 *  - injects `companyId` into every where clause and create payload,
 *  - verifies ownership before unique-where mutations (update/delete/upsert),
 * so a forgotten filter can narrow results but never leak another tenant's
 * data. Always prefer this over the raw `prisma` client in tenant code.
 */
export function tenantDb(companyId: string) {
  return prisma.$extends({
    query: {
      $allModels: {
        async $allOperations({ model, operation, args, query }) {
          if (!TENANT_MODELS.has(model)) return query(args);

          const a = args as Record<string, unknown>;

          if (operation === "create") {
            a.data = { ...(a.data as object), companyId };
            return query(args);
          }
          if (operation === "createMany" || operation === "createManyAndReturn") {
            const data = a.data;
            a.data = Array.isArray(data)
              ? data.map((d) => ({ ...d, companyId }))
              : { ...(data as object), companyId };
            return query(args);
          }

          if (WHERE_SCOPED_OPS.has(operation)) {
            a.where = { AND: [{ companyId }, (a.where as object) ?? {}] };
            return query(args);
          }

          if (UNIQUE_OPS.has(operation)) {
            // Unique inputs can't carry extra filters, so verify ownership
            // first. IDs are unguessable cuids; this is defense-in-depth.
            const delegate = (
              prisma as unknown as Record<
                string,
                { findFirst: (q: object) => Promise<unknown> }
              >
            )[camelize(model)];
            const owned = await delegate.findFirst({
              where: {
                AND: [uniqueWhereToFilter(a.where as object), { companyId }],
              },
              select: { id: true },
            });
            if (!owned) {
              if (operation === "findUnique") return null;
              if (operation === "upsert") {
                // Record doesn't exist within this tenant → force create path.
                a.update = {};
                a.create = { ...(a.create as object), companyId };
                return query(args);
              }
              throw new TenantIsolationError(model);
            }
            return query(args);
          }

          return query(args);
        },
      },
    },
  });
}

export type TenantDb = ReturnType<typeof tenantDb>;
