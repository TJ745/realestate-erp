/** Serializable notification passed to the bell + pushed over the socket. */
export type NotificationDto = {
  id: string;
  type: string;
  title: string;
  body: string | null;
  href: string | null;
  readAt: string | null;
  createdAt: string;
};

/** Maps a notification's type + data payload to its in-app destination. */
export function notificationHref(
  type: string,
  data: unknown,
): string | null {
  const payload = (data ?? {}) as Record<string, unknown>;
  switch (type) {
    case "lead.assigned":
      return typeof payload.leadId === "string"
        ? `/leads/${payload.leadId}`
        : "/leads";
    case "maintenance.assigned":
    case "maintenance.completed":
      return typeof payload.ticketId === "string"
        ? `/maintenance/${payload.ticketId}`
        : "/maintenance";
    case "calendar.assigned":
      return "/calendar";
    case "lease.expiring":
    case "rent.received":
      return typeof payload.leaseId === "string"
        ? `/leases/${payload.leaseId}`
        : "/leases";
    default:
      return null;
  }
}
