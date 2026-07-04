import "server-only";

import { prisma } from "@/lib/db";
import { emitToUser } from "@/lib/realtime";
import type { Prisma } from "@/generated/prisma/client";
import {
  notificationHref,
  type NotificationDto,
} from "@/modules/notifications/types";

/**
 * Creates an in-app notification and pushes it to the recipient's socket
 * room in one step. All notification-producing code paths go through here
 * so realtime delivery can never be forgotten.
 */
export async function notify(input: {
  companyId: string;
  userId: string;
  type: string;
  title: string;
  body?: string;
  data?: Prisma.InputJsonValue;
}): Promise<void> {
  try {
    const row = await prisma.notification.create({ data: input });
    const dto: NotificationDto = {
      id: row.id,
      type: row.type,
      title: row.title,
      body: row.body,
      href: notificationHref(row.type, row.data),
      readAt: null,
      createdAt: row.createdAt.toISOString(),
    };
    emitToUser(input.userId, "notification:new", dto);
  } catch (error) {
    // Notifications are best-effort — never break the business operation.
    console.error("[notify] failed", { type: input.type, error });
  }
}
