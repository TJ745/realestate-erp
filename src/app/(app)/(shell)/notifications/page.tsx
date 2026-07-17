import type { Metadata } from "next";
import { Bell } from "lucide-react";
import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { requireSession } from "@/lib/auth/session";
import { prisma } from "@/lib/db";
import { cn } from "@/lib/utils";
import { formatDateTime } from "@/lib/format";
import { MarkAllReadButton } from "@/modules/notifications/components/mark-all-read-button";
import { notificationHref } from "@/modules/notifications/types";

export const metadata: Metadata = { title: "Notifications" };

const PAGE_SIZE = 30;

export default async function NotificationsPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  const ctx = await requireSession();
  const { page: rawPage } = await searchParams;
  const page = Math.max(1, Number.parseInt(rawPage ?? "1", 10) || 1);

  const where = { userId: ctx.user.id };
  const [rows, total, unread] = await Promise.all([
    prisma.notification.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
    prisma.notification.count({ where }),
    prisma.notification.count({ where: { ...where, readAt: null } }),
  ]);
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <div className="mx-auto w-full max-w-2xl space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="flex size-10 items-center justify-center rounded-lg bg-slate-500/10">
            <Bell className="size-5 text-slate-400" />
          </div>
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">
              Notifications
            </h1>
            <p className="text-sm text-muted-foreground">
              {total} total{unread > 0 && ` · ${unread} unread`}
            </p>
          </div>
        </div>
        {unread > 0 && <MarkAllReadButton />}
      </div>

      {rows.length === 0 ? (
        <EmptyState
          icon={Bell}
          title="No notifications yet"
          description="Assignments and updates from your team will land here."
        />
      ) : (
        <ol className="divide-y rounded-md border">
          {rows.map((row) => {
            const href = notificationHref(row.type, row.data);
            const body = (
              <div className="flex items-start gap-3 p-3">
                <span
                  className={cn(
                    "mt-1.5 size-2 shrink-0 rounded-full",
                    row.readAt ? "bg-transparent" : "bg-primary",
                  )}
                />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-medium">{row.title}</span>
                    <Badge variant="outline" className="font-mono text-[10px]">
                      {row.type}
                    </Badge>
                  </div>
                  {row.body && (
                    <p className="text-sm text-muted-foreground">{row.body}</p>
                  )}
                  <p className="text-xs text-muted-foreground">
                    {formatDateTime(row.createdAt)}
                  </p>
                </div>
              </div>
            );
            return (
              <li key={row.id}>
                {href ? (
                  <Link
                    href={href}
                    className="block transition-colors hover:bg-accent/50"
                  >
                    {body}
                  </Link>
                ) : (
                  body
                )}
              </li>
            );
          })}
        </ol>
      )}

      {totalPages > 1 && (
        <div className="flex items-center justify-end gap-2">
          <span className="text-sm text-muted-foreground">
            Page {page} of {totalPages}
          </span>
          {page > 1 ? (
            <Button variant="outline" size="sm" asChild>
              <Link href={`/notifications?page=${page - 1}`}>Previous</Link>
            </Button>
          ) : (
            <Button variant="outline" size="sm" disabled>
              Previous
            </Button>
          )}
          {page < totalPages ? (
            <Button variant="outline" size="sm" asChild>
              <Link href={`/notifications?page=${page + 1}`}>Next</Link>
            </Button>
          ) : (
            <Button variant="outline" size="sm" disabled>
              Next
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
