import { Separator } from "@/components/ui/separator";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { Breadcrumbs } from "@/components/layout/breadcrumbs";
import { CommandPalette } from "@/components/layout/command-palette";
import { UserMenu } from "@/components/layout/user-menu";
import { prisma } from "@/lib/db";
import { NotificationsBell } from "@/modules/notifications/components/notifications-bell";
import {
  notificationHref,
  type NotificationDto,
} from "@/modules/notifications/types";
import type { ShellUser } from "@/components/layout/types";

export async function AppHeader({
  permissions,
  userId,
  user,
}: {
  permissions: string[];
  userId: string;
  user: ShellUser;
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
    <header className="sticky top-0 z-20 flex h-14 shrink-0 items-center gap-2 border-b bg-background/95 px-4 backdrop-blur-sm print:hidden">
      <SidebarTrigger className="-ml-1" />
      <Separator orientation="vertical" className="mr-2 h-4" />
      <Breadcrumbs />
      <div className="ml-auto flex items-center gap-2">
        <CommandPalette permissions={permissions} />
        <NotificationsBell initial={notifications} initialUnread={unread} />
        <Separator orientation="vertical" className="h-6" />
        <UserMenu user={user} />
      </div>
    </header>
  );
}
