"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { prisma } from "@/lib/db";
import { createUserAction } from "@/lib/safe-action";

/** Marks one notification read — scoped to the caller, never cross-user. */
export const markNotificationRead = createUserAction({
  schema: z.object({ id: z.string().min(1) }),
  handler: async ({ id }, ctx) => {
    await prisma.notification.updateMany({
      where: { id, userId: ctx.user.id, readAt: null },
      data: { readAt: new Date() },
    });
    revalidatePath("/notifications");
    return { id };
  },
});

export const markAllNotificationsRead = createUserAction({
  schema: z.object({}),
  handler: async (_input, ctx) => {
    const result = await prisma.notification.updateMany({
      where: { userId: ctx.user.id, readAt: null },
      data: { readAt: new Date() },
    });
    revalidatePath("/notifications");
    return { count: result.count };
  },
});
