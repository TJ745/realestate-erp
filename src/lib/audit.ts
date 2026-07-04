import "server-only";

import { headers } from "next/headers";

import { prisma } from "@/lib/db";
import type { Prisma } from "@/generated/prisma/client";

type AuditEntry = {
  companyId?: string;
  actorId?: string;
  /** Dot-notation action, e.g. "company.create", "role.update". */
  action: string;
  entityType: string;
  entityId?: string;
  before?: Prisma.InputJsonValue;
  after?: Prisma.InputJsonValue;
};

/**
 * Writes an audit log entry. Fire-and-forget by design: an audit failure
 * is logged but never breaks the business operation that triggered it.
 */
export async function writeAuditLog(entry: AuditEntry): Promise<void> {
  try {
    const h = await headers();
    await prisma.auditLog.create({
      data: {
        ...entry,
        ipAddress:
          h.get("x-forwarded-for")?.split(",")[0]?.trim() ??
          h.get("x-real-ip") ??
          undefined,
        userAgent: h.get("user-agent") ?? undefined,
      },
    });
  } catch (error) {
    console.error("[audit] failed to write audit log", { entry, error });
  }
}

type ActivityEntry = {
  companyId: string;
  userId?: string;
  /** Dot-notation type, e.g. "lead.status_changed". */
  type: string;
  description: string;
  metadata?: Prisma.InputJsonValue;
};

/** Writes a user-facing activity feed entry. Also fire-and-forget. */
export async function writeActivityLog(entry: ActivityEntry): Promise<void> {
  try {
    await prisma.activityLog.create({ data: entry });
  } catch (error) {
    console.error("[activity] failed to write activity log", { entry, error });
  }
}
