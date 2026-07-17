"use server";

import { z } from "zod";

import { hasPermission } from "@/lib/auth/session";
import { createCompanyAction } from "@/lib/safe-action";

export type GlobalSearchResult = {
  id: string;
  type: "contact" | "lead" | "vendor" | "building" | "unit" | "lease" | "sale" | "ticket";
  title: string;
  subtitle: string | null;
  href: string;
};

const searchSchema = z.object({ query: z.string().min(1).max(100) });

const RESULTS_PER_TYPE = 5;

/**
 * Global record search for the header command palette. Every branch is
 * gated by the caller's own permission for that resource, and every
 * query runs through the tenant-scoped db, so results can never cross a
 * company boundary or reveal data the viewer couldn't otherwise see.
 */
export const globalSearch = createCompanyAction({
  schema: searchSchema,
  handler: async ({ query }, { ctx, db }) => {
    const q = query.trim();
    if (q.length < 2) return [];

    const results: GlobalSearchResult[] = [];
    const contains = { contains: q, mode: "insensitive" as const };
    const tasks: Promise<void>[] = [];

    if (hasPermission(ctx, "contact:view")) {
      tasks.push(
        db.contact
          .findMany({
            where: {
              OR: [
                { firstName: contains },
                { lastName: contains },
                { email: contains },
                { phone: { contains: q } },
                { organization: contains },
              ],
            },
            select: {
              id: true,
              firstName: true,
              lastName: true,
              organization: true,
            },
            take: RESULTS_PER_TYPE,
          })
          .then((rows) => {
            for (const r of rows) {
              results.push({
                id: r.id,
                type: "contact",
                title: `${r.firstName} ${r.lastName}`,
                subtitle: r.organization,
                href: `/contacts/${r.id}`,
              });
            }
          }),
      );
    }

    if (hasPermission(ctx, "lead:view")) {
      tasks.push(
        db.lead
          .findMany({
            where: { title: contains },
            select: { id: true, title: true, stage: true },
            take: RESULTS_PER_TYPE,
          })
          .then((rows) => {
            for (const r of rows) {
              results.push({
                id: r.id,
                type: "lead",
                title: r.title,
                subtitle: r.stage,
                href: `/leads/${r.id}`,
              });
            }
          }),
      );
    }

    if (hasPermission(ctx, "vendor:view")) {
      tasks.push(
        db.vendor
          .findMany({
            where: {
              OR: [
                { name: contains },
                { contactPerson: contains },
                { email: contains },
                { phone: { contains: q } },
              ],
            },
            select: { id: true, name: true, category: true },
            take: RESULTS_PER_TYPE,
          })
          .then((rows) => {
            for (const r of rows) {
              results.push({
                id: r.id,
                type: "vendor",
                title: r.name,
                subtitle: r.category,
                href: "/vendors",
              });
            }
          }),
      );
    }

    if (hasPermission(ctx, "property:view")) {
      tasks.push(
        db.building
          .findMany({
            where: {
              OR: [{ name: contains }, { address: contains }, { city: contains }],
            },
            select: { id: true, name: true, city: true },
            take: RESULTS_PER_TYPE,
          })
          .then((rows) => {
            for (const r of rows) {
              results.push({
                id: r.id,
                type: "building",
                title: r.name,
                subtitle: r.city,
                href: `/properties/${r.id}`,
              });
            }
          }),
      );
      tasks.push(
        db.unit
          .findMany({
            where: { unitNumber: contains },
            select: {
              id: true,
              unitNumber: true,
              buildingId: true,
              building: { select: { name: true } },
            },
            take: RESULTS_PER_TYPE,
          })
          .then((rows) => {
            for (const r of rows) {
              results.push({
                id: r.id,
                type: "unit",
                title: `${r.building.name} · ${r.unitNumber}`,
                subtitle: "Unit",
                href: `/properties/${r.buildingId}`,
              });
            }
          }),
      );
    }

    if (hasPermission(ctx, "lease:view")) {
      tasks.push(
        db.lease
          .findMany({
            where: {
              OR: [
                { leaseNumber: contains },
                { tenant: { firstName: contains } },
                { tenant: { lastName: contains } },
              ],
            },
            select: {
              id: true,
              leaseNumber: true,
              tenant: { select: { firstName: true, lastName: true } },
            },
            take: RESULTS_PER_TYPE,
          })
          .then((rows) => {
            for (const r of rows) {
              results.push({
                id: r.id,
                type: "lease",
                title: r.leaseNumber,
                subtitle: `${r.tenant.firstName} ${r.tenant.lastName}`,
                href: `/leases/${r.id}`,
              });
            }
          }),
      );
    }

    if (hasPermission(ctx, "sale:view")) {
      tasks.push(
        db.sale
          .findMany({
            where: {
              OR: [
                { saleNumber: contains },
                { buyer: { firstName: contains } },
                { buyer: { lastName: contains } },
              ],
            },
            select: {
              id: true,
              saleNumber: true,
              buyer: { select: { firstName: true, lastName: true } },
            },
            take: RESULTS_PER_TYPE,
          })
          .then((rows) => {
            for (const r of rows) {
              results.push({
                id: r.id,
                type: "sale",
                title: r.saleNumber,
                subtitle: `${r.buyer.firstName} ${r.buyer.lastName}`,
                href: `/sales/${r.id}`,
              });
            }
          }),
      );
    }

    if (hasPermission(ctx, "maintenance:view")) {
      tasks.push(
        db.maintenanceTicket
          .findMany({
            where: { OR: [{ ticketNumber: contains }, { title: contains }] },
            select: { id: true, ticketNumber: true, title: true },
            take: RESULTS_PER_TYPE,
          })
          .then((rows) => {
            for (const r of rows) {
              results.push({
                id: r.id,
                type: "ticket",
                title: r.ticketNumber,
                subtitle: r.title,
                href: `/maintenance/${r.id}`,
              });
            }
          }),
      );
    }

    await Promise.all(tasks);
    return results.slice(0, 25);
  },
});
