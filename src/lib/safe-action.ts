import "server-only";

import { z } from "zod";

import {
  assertCompany,
  assertSession,
  assertSuperAdmin,
  AuthenticationError,
  AuthorizationError,
  hasPermission,
  type ActiveMembership,
  type SessionContext,
} from "@/lib/auth/session";
import { tenantDb, TenantIsolationError, type TenantDb } from "@/lib/tenant";
import type { Permission } from "@/lib/permissions/catalog";

export type ActionResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: string; fieldErrors?: Record<string, string[]> };

/**
 * Business-rule failure whose message is safe to show to the user
 * (e.g. "Branch code already in use"). Throw from action handlers.
 */
export class ActionError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ActionError";
  }
}

export type CompanyActionContext = {
  ctx: SessionContext & { membership: ActiveMembership };
  /** Prisma client hard-scoped to the caller's active company. */
  db: TenantDb;
  companyId: string;
};

/**
 * Standard wrapper for tenant-scoped Server Actions. Guarantees, in order:
 * authentication → company membership → permission check → Zod validation.
 * The handler receives validated input plus a tenant-scoped Prisma client,
 * and any thrown error is mapped to a safe, typed ActionResult so raw
 * error internals never reach the client.
 */
export function createCompanyAction<S extends z.ZodType, T>(options: {
  schema: S;
  permission?: Permission;
  handler: (input: z.output<S>, action: CompanyActionContext) => Promise<T>;
}) {
  return async (rawInput: z.input<S>): Promise<ActionResult<T>> => {
    try {
      const ctx = await assertCompany();
      if (options.permission && !hasPermission(ctx, options.permission)) {
        throw new AuthorizationError(
          `Missing permission: ${options.permission}`,
        );
      }

      const parsed = options.schema.safeParse(rawInput);
      if (!parsed.success) {
        const flattened = z.flattenError(parsed.error);
        return {
          ok: false,
          error: "Validation failed. Check the highlighted fields.",
          fieldErrors: flattened.fieldErrors as Record<string, string[]>,
        };
      }

      const companyId = ctx.membership.companyId;
      const data = await options.handler(parsed.data, {
        ctx,
        db: tenantDb(companyId),
        companyId,
      });
      return { ok: true, data };
    } catch (error) {
      return toActionError(error);
    }
  };
}

/**
 * Wrapper for actions that only need an authenticated user (no company
 * membership yet) — e.g. onboarding, accepting an invitation.
 */
export function createUserAction<S extends z.ZodType, T>(options: {
  schema: S;
  handler: (input: z.output<S>, ctx: SessionContext) => Promise<T>;
}) {
  return async (rawInput: z.input<S>): Promise<ActionResult<T>> => {
    try {
      const ctx = await assertSession();
      const parsed = options.schema.safeParse(rawInput);
      if (!parsed.success) {
        const flattened = z.flattenError(parsed.error);
        return {
          ok: false,
          error: "Validation failed. Check the highlighted fields.",
          fieldErrors: flattened.fieldErrors as Record<string, string[]>,
        };
      }
      const data = await options.handler(parsed.data, ctx);
      return { ok: true, data };
    } catch (error) {
      return toActionError(error);
    }
  };
}

/**
 * Wrapper for platform-operator-only Server Actions (superadmin console) —
 * unrelated to any company membership, gated purely on `User.isSuperAdmin`.
 */
export function createSuperAdminAction<S extends z.ZodType, T>(options: {
  schema: S;
  handler: (input: z.output<S>, ctx: SessionContext) => Promise<T>;
}) {
  return async (rawInput: z.input<S>): Promise<ActionResult<T>> => {
    try {
      const ctx = await assertSuperAdmin();
      const parsed = options.schema.safeParse(rawInput);
      if (!parsed.success) {
        const flattened = z.flattenError(parsed.error);
        return {
          ok: false,
          error: "Validation failed. Check the highlighted fields.",
          fieldErrors: flattened.fieldErrors as Record<string, string[]>,
        };
      }
      const data = await options.handler(parsed.data, ctx);
      return { ok: true, data };
    } catch (error) {
      return toActionError(error);
    }
  };
}

function toActionError(error: unknown): ActionResult<never> {
  if (
    error instanceof ActionError ||
    error instanceof AuthenticationError ||
    error instanceof AuthorizationError ||
    error instanceof TenantIsolationError
  ) {
    return { ok: false, error: error.message };
  }
  // Next.js redirect()/notFound() must propagate.
  if (
    error instanceof Error &&
    "digest" in error &&
    typeof error.digest === "string" &&
    (error.digest.startsWith("NEXT_REDIRECT") ||
      error.digest === "NEXT_NOT_FOUND")
  ) {
    throw error;
  }
  console.error("[action] unhandled error", error);
  return { ok: false, error: "Something went wrong. Please try again." };
}
