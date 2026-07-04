import { Separator } from "@/components/ui/separator";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { CommandPalette } from "@/components/layout/command-palette";
import { prisma } from "@/lib/db";
import { NotificationsBell } from "@/modules/notifications/components/notifications-bell";
import {
  notificationHref,
  type NotificationDto,
} from "@/modules/notifications/types";

export async function AppHeader({
  permissions,
  userId,
}: {
  permissions: string[];
  userId: string;
}) {
  const [rows, unread] = await Promise.all([
    prisma.notification.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      take: 15,
    }),
    prisma.notification.count({ where: { userId, readAt: null } }),
  ]);

  const notifications: NotificationDto[] = rows.map((row) => ({
    id: row.id,
    type: row.type,
    title: row.title,
    body: row.body,
    href: notificationHref(row.type, row.data),
    readAt: row.readAt?.toISOString() ?? null,
    createdAt: row.createdAt.toISOString(),
  }));

  return (
    <header className="flex h-14 shrink-0 items-center gap-2 border-b px-4 print:hidden">
      <SidebarTrigger className="-ml-1" />
      <Separator orientation="vertical" className="mr-2 h-4" />
      <div className="ml-auto flex items-center gap-2">
        <CommandPalette permissions={permissions} />
        <NotificationsBell initial={notifications} initialUnread={unread} />
      </div>
    </header>
  );
}
