/**
 * Maintenance ticket status → color mapping. Previously copy-pasted
 * verbatim across `maintenance/page.tsx`, `maintenance/[ticketId]/page.tsx`,
 * and the portal page — kept here as the single source of truth so the
 * three can't silently drift out of sync again.
 */
export const TICKET_STATUS_STYLES: Record<string, string> = {
  REQUESTED: "border-sky-400/40 text-sky-400",
  APPROVED: "border-violet-400/40 text-violet-400",
  ASSIGNED: "border-amber-400/40 text-amber-400",
  IN_PROGRESS: "border-orange-400/40 text-orange-400",
  COMPLETED: "border-emerald-400/40 text-emerald-400",
  INVOICED: "border-emerald-400/40 text-emerald-400",
  CLOSED: "text-muted-foreground",
  REJECTED: "text-muted-foreground",
  CANCELLED: "text-muted-foreground",
};
