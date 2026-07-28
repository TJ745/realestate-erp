import "server-only";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";

import { auth } from "@/lib/auth/auth";
import { prisma } from "@/lib/db";
import type {
  Branch,
  Company,
  Membership,
  Role,
} from "@/generated/prisma/client";
import { ALL_PERMISSIONS, type Permission } from "@/lib/permissions/catalog";

/**
 * The Company Owner role is documented (and shown in the UI) as always
 * holding every permission, permanently locked from editing. Treating that
 * as a live invariant here — rather than trusting the permissions array
 * snapshotted onto the Role row at company-creation time — means it can
 * never silently fall behind as new permissions are added to the catalog
 * (which a stored snapshot otherwise would, for every company created
 * before that catalog change).
 */
const COMPANY_OWNER_ROLE_NAME = "Company Owner";

export class AuthenticationError extends Error {
  constructor(message = "You must be signed in to perform this action.") {
    super(message);
    this.name = "AuthenticationError";
  }
}

export class AuthorizationError extends Error {
  constructor(message = "You do not have permission to perform this action.") {
    super(message);
    this.name = "AuthorizationError";
  }
}

/** Raw BetterAuth session, memoized per request. */
export const getSession = cache(async () => {
  return auth.api.getSession({ headers: await headers() });
});

export type ActiveMembership = Membership & {
  role: Role;
  company: Company;
  branch: Branch | null;
};

export type SessionContext = {
  user: {
    id: string;
    name: string;
    email: string;
    image: string | null | undefined;
    isSuperAdmin: boolean;
  };
  /** Membership in the currently active company; null until onboarded. */
  membership: ActiveMembership | null;
  /** All active memberships (for the company switcher). */
  memberships: ActiveMembership[];
  permissions: ReadonlySet<Permission>;
};

/**
 * Session + tenant context, memoized per request. Resolves the active
 * company from user.activeCompanyId, falling back to the first active
 * membership. Super admins get every permission implicitly.
 */
export const getSessionContext = cache(
  async (): Promise<SessionContext | null> => {
    const session = await getSession();
    if (!session) return null;

    // BetterAuth caches the session (incl. the user row) in a signed cookie
    // for a few minutes (see `cookieCache` in auth.ts). Actions like
    // setActiveCompany write straight to the User row via Prisma, so the
    // cookie's copy of activeCompanyId/isSuperAdmin can be stale right
    // after a switch. Re-read those two fields fresh on every request.
    const [freshUser, memberships] = await Promise.all([
      prisma.user.findUnique({
        where: { id: session.user.id },
        select: { activeCompanyId: true, isSuperAdmin: true },
      }),
      prisma.membership.findMany({
        where: {
          userId: session.user.id,
          status: "ACTIVE",
          company: { status: "ACTIVE" },
        },
        include: { role: true, company: true, branch: true },
        orderBy: { createdAt: "asc" },
      }) as Promise<ActiveMembership[]>,
    ]);

    const activeCompanyId = freshUser?.activeCompanyId ?? null;
    const membership =
      memberships.find((m) => m.companyId === activeCompanyId) ??
      memberships[0] ??
      null;

    const isCompanyOwner =
      membership?.role.isSystem &&
      membership.role.name === COMPANY_OWNER_ROLE_NAME;
    const permissions = isCompanyOwner
      ? new Set(ALL_PERMISSIONS)
      : new Set((membership?.role.permissions ?? []) as Permission[]);

    return {
      user: {
        id: session.user.id,
        name: session.user.name,
        email: session.user.email,
        image: session.user.image,
        isSuperAdmin: freshUser?.isSuperAdmin ?? session.user.isSuperAdmin ?? false,
      },
      membership,
      memberships,
      permissions,
    };
  },
);

export function hasPermission(
  ctx: SessionContext,
  permission: Permission,
): boolean {
  if (ctx.user.isSuperAdmin) return true;
  return ctx.permissions.has(permission);
}

// ---------------------------------------------------------------
// Page guards — redirect. Use inside Server Components / layouts.
// ---------------------------------------------------------------

export async function requireSession(): Promise<SessionContext> {
  const ctx = await getSessionContext();
  if (!ctx) redirect("/sign-in");
  return ctx;
}

/** Requires an active company membership; sends new users to onboarding. */
export async function requireCompany(): Promise<
  SessionContext & { membership: ActiveMembership }
> {
  const ctx = await requireSession();
  if (!ctx.membership) redirect("/onboarding");
  return ctx as SessionContext & { membership: ActiveMembership };
}

export async function requirePermission(
  permission: Permission,
): Promise<SessionContext & { membership: ActiveMembership }> {
  const ctx = await requireCompany();
  if (!hasPermission(ctx, permission)) redirect("/dashboard?error=forbidden");
  return ctx;
}

/** Requires the platform-operator flag; unrelated to any company membership. */
export async function requireSuperAdmin(): Promise<SessionContext> {
  const ctx = await requireSession();
  if (!ctx.user.isSuperAdmin) redirect("/dashboard");
  return ctx;
}

// ---------------------------------------------------------------
// Action guards — throw. Use inside Server Actions / route handlers.
// ---------------------------------------------------------------

export async function assertSession(): Promise<SessionContext> {
  const ctx = await getSessionContext();
  if (!ctx) throw new AuthenticationError();
  return ctx;
}

export async function assertCompany(): Promise<
  SessionContext & { membership: ActiveMembership }
> {
  const ctx = await assertSession();
  if (!ctx.membership) {
    throw new AuthorizationError("You are not a member of any company.");
  }
  return ctx as SessionContext & { membership: ActiveMembership };
}

export async function assertPermission(
  permission: Permission,
): Promise<SessionContext & { membership: ActiveMembership }> {
  const ctx = await assertCompany();
  if (!hasPermission(ctx, permission)) {
    throw new AuthorizationError(`Missing permission: ${permission}`);
  }
  return ctx;
}

export async function assertSuperAdmin(): Promise<SessionContext> {
  const ctx = await assertSession();
  if (!ctx.user.isSuperAdmin) {
    throw new AuthorizationError("Super admin access required.");
  }
  return ctx;
}
