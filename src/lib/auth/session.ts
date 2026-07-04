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
import type { Permission } from "@/lib/permissions/catalog";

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

    const memberships = (await prisma.membership.findMany({
      where: {
        userId: session.user.id,
        status: "ACTIVE",
        company: { status: "ACTIVE" },
      },
      include: { role: true, company: true, branch: true },
      orderBy: { createdAt: "asc" },
    })) as ActiveMembership[];

    const activeCompanyId = session.user.activeCompanyId ?? null;
    const membership =
      memberships.find((m) => m.companyId === activeCompanyId) ??
      memberships[0] ??
      null;

    const permissions = new Set(
      (membership?.role.permissions ?? []) as Permission[],
    );

    return {
      user: {
        id: session.user.id,
        name: session.user.name,
        email: session.user.email,
        image: session.user.image,
        isSuperAdmin: session.user.isSuperAdmin ?? false,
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
