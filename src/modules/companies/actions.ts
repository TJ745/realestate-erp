"use server";

import { z } from "zod";

import { prisma } from "@/lib/db";
import { writeAuditLog } from "@/lib/audit";
import { AuthorizationError } from "@/lib/auth/session";
import { ROLE_TEMPLATES } from "@/lib/permissions/catalog";
import {
  ActionError,
  createCompanyAction,
  createUserAction,
} from "@/lib/safe-action";
import {
  createCompanySchema,
  updateCompanySchema,
} from "@/modules/companies/schemas";

function slugify(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)+/g, "")
    .slice(0, 48);
}

async function uniqueSlug(name: string): Promise<string> {
  const base = slugify(name) || "company";
  const taken = await prisma.company.findMany({
    where: { slug: { startsWith: base } },
    select: { slug: true },
  });
  if (!taken.some((c) => c.slug === base)) return base;
  const slugs = new Set(taken.map((c) => c.slug));
  for (let i = 2; ; i++) {
    const candidate = `${base}-${i}`;
    if (!slugs.has(candidate)) return candidate;
  }
}

/**
 * Onboarding: creates the company with its head-office branch, seeds the
 * system role templates, and makes the caller Company Owner. One user can
 * belong to many companies; this only sets the new one active.
 */
export const createCompany = createUserAction({
  schema: createCompanySchema,
  handler: async (input, ctx) => {
    // New companies are gatekept by superadmin-approved access requests (see
    // /request-access + the admin console) — every company on this platform
    // publishes to one shared public marketplace, so an open self-serve
    // signup would let anyone immediately publish junk there. Superadmins
    // themselves are exempt so they can always test onboarding.
    const approval = ctx.user.isSuperAdmin
      ? null
      : await prisma.accessRequest.findFirst({
          where: { email: ctx.user.email, status: "APPROVED", usedAt: null },
        });
    if (!ctx.user.isSuperAdmin && !approval) {
      throw new ActionError(
        "Your account doesn't have approved access yet. Request access first.",
      );
    }

    const slug = await uniqueSlug(input.name);
    const trialEndsAt = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000);

    const company = await prisma.$transaction(async (tx) => {
      const company = await tx.company.create({
        data: {
          name: input.name,
          slug,
          country: input.country,
          currency: input.currency,
          timezone: input.timezone,
          subscription: {
            create: { plan: "TRIAL", status: "TRIALING", trialEndsAt },
          },
        },
      });

      const branch = await tx.branch.create({
        data: {
          companyId: company.id,
          name: input.branchName,
          code: "HQ",
          isHeadquarters: true,
        },
      });

      await tx.role.createMany({
        data: ROLE_TEMPLATES.map((t) => ({
          companyId: company.id,
          name: t.name,
          description: t.description,
          isSystem: t.isSystem,
          permissions: t.permissions,
        })),
      });

      const ownerRole = await tx.role.findUniqueOrThrow({
        where: {
          companyId_name: { companyId: company.id, name: "Company Owner" },
        },
      });

      await tx.membership.create({
        data: {
          userId: ctx.user.id,
          companyId: company.id,
          branchId: branch.id,
          roleId: ownerRole.id,
        },
      });

      await tx.user.update({
        where: { id: ctx.user.id },
        data: { activeCompanyId: company.id },
      });

      if (approval) {
        await tx.accessRequest.update({
          where: { id: approval.id },
          data: { usedAt: new Date() },
        });
      }

      return company;
    });

    await writeAuditLog({
      companyId: company.id,
      actorId: ctx.user.id,
      action: "company.create",
      entityType: "Company",
      entityId: company.id,
      after: { name: company.name, slug: company.slug },
    });

    return { companyId: company.id, slug: company.slug };
  },
});

/** Switches the caller's active company (company switcher in the shell). */
export const setActiveCompany = createUserAction({
  schema: z.object({ companyId: z.string().min(1) }),
  handler: async (input, ctx) => {
    const membership = await prisma.membership.findUnique({
      where: {
        userId_companyId: { userId: ctx.user.id, companyId: input.companyId },
      },
      include: { company: { select: { status: true } } },
    });
    if (
      !membership ||
      membership.status !== "ACTIVE" ||
      membership.company.status !== "ACTIVE"
    ) {
      throw new AuthorizationError("You are not a member of that company.");
    }
    await prisma.user.update({
      where: { id: ctx.user.id },
      data: { activeCompanyId: input.companyId },
    });
    return { companyId: input.companyId };
  },
});

/** Updates company profile settings. */
export const updateCompany = createCompanyAction({
  schema: updateCompanySchema,
  permission: "company:update",
  handler: async (input, { ctx, companyId }) => {
    const before = await prisma.company.findUniqueOrThrow({
      where: { id: companyId },
      select: {
        name: true,
        email: true,
        phone: true,
        website: true,
        address: true,
        city: true,
        country: true,
        currency: true,
        timezone: true,
      },
    });
    const company = await prisma.company.update({
      where: { id: companyId },
      data: input,
    });
    await writeAuditLog({
      companyId,
      actorId: ctx.user.id,
      action: "company.update",
      entityType: "Company",
      entityId: companyId,
      before,
      after: input,
    });
    return { companyId: company.id };
  },
});

/** Sets the company logo — separate from the profile form so it saves immediately on upload. */
export const setCompanyLogo = createCompanyAction({
  schema: z.object({ logoUrl: z.url() }),
  permission: "company:update",
  handler: async ({ logoUrl }, { ctx, companyId }) => {
    await prisma.company.update({
      where: { id: companyId },
      data: { logo: logoUrl },
    });
    await writeAuditLog({
      companyId,
      actorId: ctx.user.id,
      action: "company.update_logo",
      entityType: "Company",
      entityId: companyId,
    });
    return { logoUrl };
  },
});
