"use client";

import { Bell, CheckCheck } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { io, type Socket } from "socket.io-client";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { timeAgo } from "@/lib/format";
import {
  markAllNotificationsRead,
  markNotificationRead,
} from "@/modules/notifications/actions";
import type { NotificationDto } from "@/modules/notifications/types";

export function NotificationsBell({
  initial,
  initialUnread,
}: {
  initial: NotificationDto[];
  initialUnread: number;
}) {
  const router = useRouter();
  const [items, setItems] = useState(initial);
  const [unread, setUnread] = useState(initialUnread);
  const [open, setOpen] = useState(false);

  // Resync when the server re-renders the shell (navigation, refresh).
  useEffect(() => setItems(initial), [initial]);
  useEffect(() => setUnread(initialUnread), [initialUnread]);

  // Live push — no-ops harmlessly when the socket server isn't running.
  useEffect(() => {
    let socket: Socket | undefined;
    try {
      socket = io({
        path: "/api/socketio",
        reconnectionAttempts: 3,
        timeout: 5000,
      });
      socket.on("notification:new", (notification: NotificationDto) => {
        setItems((prev) => [notification, ...prev].slice(0, 15));
        setUnread((count) => count + 1);
        toast(notification.title, { description: notification.body });
      });
      socket.on("connect_error", () => {
        // Realtime unavailable (plain `next dev` / serverless) — stay
        // quiet; reconnectionAttempts caps the retries.
      });
    } catch {
      // socket.io-client failed to init — bell works without realtime.
    }
    return () => {
      socket?.disconnect();
    };
  }, []);

  async function handleOpen(notification: NotificationDto) {
    setOpen(false);
    if (!notification.readAt) {
      setItems((prev) =>
        prev.map((item) =>
          item.id === notification.id
            ? { ...item, readAt: new Date().toISOString() }
            : item,
        ),
      );
      setUnread((count) => Math.max(0, count - 1));
      void markNotificationRead({ id: notification.id });
    }
    if (notification.href) router.push(notification.href);
  }

  async function handleMarkAll() {
    setItems((prev) =>
      prev.map((item) => ({
        ...item,
        readAt: item.readAt ?? new Date().toISOString(),
      })),
    );
    setUnread(0);
    await markAllNotificationsRead({});
    router.refresh();
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="icon" className="relative size-8">
          <Bell className="size-4" />
          {unread > 0 && (
            <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-semibold text-primary-foreground">
              {unread > 9 ? "9+" : unread}
            </span>
          )}
          <span className="sr-only">Notifications</span>
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-96 p-0">
        <div className="flex items-center justify-between border-b px-3 py-2">
          <span className="text-sm font-medium">Notifications</span>
          {unread > 0 && (
            <Button
              variant="ghost"
              size="sm"
              className="h-7 text-xs"
              onClick={handleMarkAll}
            >
              <CheckCheck className="size-3.5" />
              Mark all read
            </Button>
          )}
        </div>
        {items.length === 0 ? (
          <p className="px-3 py-8 text-center text-sm text-muted-foreground">
            You&apos;re all caught up.
          </p>
        ) : (
          <ol className="max-h-96 overflow-y-auto">
            {items.map((notification) => (
              <li key={notification.id}>
                <button
                  type="button"
                  onClick={() => handleOpen(notification)}
                  className="flex w-full items-start gap-2 border-b px-3 py-2.5 text-left transition-colors last:border-b-0 hover:bg-accent/50"
                >
                  <span
                    className={cn(
                      "mt-1.5 size-2 shrink-0 rounded-full",
                      notification.readAt ? "bg-transparent" : "bg-primary",
                    )}
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-medium">
                      {notification.title}
                    </span>
                    {notification.body && (
                      <span className="block truncate text-xs text-muted-foreground">
                        {notification.body}
                      </span>
                    )}
                    <span className="block text-[11px] text-muted-foreground">
                      {timeAgo(notification.createdAt)}
                    </span>
                  </span>
                </button>
              </li>
            ))}
          </ol>
        )}
        <div className="border-t px-3 py-2 text-center">
          <Link
            href="/notifications"
            onClick={() => setOpen(false)}
            className="text-xs text-muted-foreground hover:text-foreground hover:underline"
          >
            View all notifications
          </Link>
        </div>
      </PopoverContent>
    </Popover>
  );
}
