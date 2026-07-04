import type { Metadata } from "next";
import { CircleDot, Hammer, Plus, TriangleAlert, Wrench } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { hasPermission, requirePermission } from "@/lib/auth/session";
import { prisma } from "@/lib/db";
import { cn } from "@/lib/utils";
import { formatDate } from "@/lib/format";
import { MaintenanceToolbar } from "@/modules/maintenance/components/maintenance-toolbar";
import { TicketDialog } from "@/modules/maintenance/components/ticket-dialog";
import {
  TICKET_PRIORITIES,
  TICKET_STATUSES,
} from "@/modules/maintenance/schemas";
import type {
  BuildingOption,
  TenantPickerOption,
  TicketListRow,
  UnitPickerOption,
} from "@/modules/maintenance/types";

export const metadata: Metadata = { title: "Maintenance" };

const PAGE_SIZE = 25;
const OPEN_STATUSES = [
  "REQUESTED",
  "APPROVED",
  "ASSIGNED",
  "IN_PROGRESS",
] as const;

const STATUS_STYLES: Record<string, string> = {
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

const PRIORITY_STYLES: Record<string, string> = {
  LOW: "text-muted-foreground",
  MEDIUM: "text-blue-400",
  HIGH: "text-amber-400",
  URGENT: "text-red-400",
};

function enumLabel(value: string): string {
  return value
    .split("_")
    .map((part) => part.charAt(0) + part.slice(1).toLowerCase())
    .join(" ");
}

export default async function MaintenancePage({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string;
    status?: string;
    priority?: string;
    page?: string;
  }>;
}) {
  const ctx = await requirePermission("maintenance:view");
  const companyId = ctx.membership.companyId;
  const { q, status, priority, page: rawPage } = await searchParams;
  const page = Math.max(1, Number.parseInt(rawPage ?? "1", 10) || 1);

  const statusFilter = TICKET_STATUSES.find((s) => s === status);
  const priorityFilter = TICKET_PRIORITIES.find((p) => p === priority);
  const where = {
    companyId,
    ...(statusFilter
      ? { status: statusFilter }
      : status === "all"
        ? {}
        : { status: { in: [...OPEN_STATUSES] } }),
    ...(priorityFilter ? { priority: priorityFilter } : {}),
    ...(q
      ? {
          OR: [
            { ticketNumber: { contains: q, mode: "insensitive" as const } },
            { title: { contains: q, mode: "insensitive" as const } },
            {
              building: { name: { contains: q, mode: "insensitive" as const } },
            },
            { unit: { unitNumber: { contains: q, mode: "insensitive" as const } } },
          ],
        }
      : {}),
  };

  const [
    tickets,
    total,
    openCount,
    inProgressCount,
    urgentCount,
    buildingRows,
    unitRows,
    tenantRows,
  ] = await Promise.all([
    prisma.maintenanceTicket.findMany({
      where,
      include: {
        building: { select: { name: true } },
        unit: { select: { unitNumber: true } },
        assignee: { select: { name: true } },
        vendor: { select: { name: true } },
      },
      orderBy: [{ createdAt: "desc" }],
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
    prisma.maintenanceTicket.count({ where }),
    prisma.maintenanceTicket.count({
      where: { companyId, status: { in: [...OPEN_STATUSES] } },
    }),
    prisma.maintenanceTicket.count({
      where: { companyId, status: "IN_PROGRESS" },
    }),
    prisma.maintenanceTicket.count({
      where: {
        companyId,
        priority: "URGENT",
        status: { in: [...OPEN_STATUSES] },
      },
    }),
    prisma.building.findMany({
      where: { companyId },
      select: { id: true, name: true },
      orderBy: { name: "asc" },
      take: 500,
    }),
    prisma.unit.findMany({
      where: { companyId },
      select: {
        id: true,
        buildingId: true,
        unitNumber: true,
        building: { select: { name: true } },
      },
      orderBy: [{ building: { name: "asc" } }, { unitNumber: "asc" }],
      take: 500,
    }),
    prisma.contact.findMany({
      where: { companyId, status: "ACTIVE", types: { has: "TENANT" } },
      select: { id: true, firstName: true, lastName: true },
      orderBy: [{ firstName: "asc" }],
      take: 500,
    }),
  ]);

  const rows: TicketListRow[] = tickets.map((t) => ({
    id: t.id,
    ticketNumber: t.ticketNumber,
    title: t.title,
    category: t.category,
    priority: t.priority,
    status: t.status,
    locationLabel: t.unit
      ? `${t.building?.name ?? ""} · ${t.unit.unitNumber}`
      : (t.building?.name ?? "—"),
    assigneeName: t.assignee?.name ?? null,
    vendorName: t.vendor?.name ?? null,
    createdAt: t.createdAt.toISOString(),
  }));

  const buildings: BuildingOption[] = buildingRows;
  const units: UnitPickerOption[] = unitRows.map((u) => ({
    id: u.id,
    buildingId: u.buildingId,
    label: `${u.building.name} · ${u.unitNumber}`,
  }));
  const tenants: TenantPickerOption[] = tenantRows.map((c) => ({
    id: c.id,
    name: `${c.firstName} ${c.lastName}`,
  }));

  const stats = [
    { title: "Open tickets", value: openCount, icon: CircleDot },
    { title: "In progress", value: inProgressCount, icon: Hammer },
    { title: "Urgent open", value: urgentCount, icon: TriangleAlert },
  ];

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            Maintenance
          </h1>
          <p className="text-sm text-muted-foreground">
            Requests, approvals, technician work, and invoicing
          </p>
        </div>
        {hasPermission(ctx, "maintenance:create") && (
          <TicketDialog
            buildings={buildings}
            units={units}
            tenants={tenants}
            trigger={
              <Button size="sm">
                <Plus className="size-4" />
                New request
              </Button>
            }
          />
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        {stats.map((stat) => (
          <Card key={stat.title}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                {stat.title}
              </CardTitle>
              <stat.icon className="size-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-semibold">{stat.value}</div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Suspense>
        <MaintenanceToolbar />
      </Suspense>

      {rows.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-md border border-dashed py-16 text-center">
          <Wrench className="size-8 text-muted-foreground" />
          <div>
            <p className="font-medium">No tickets found</p>
            <p className="text-sm text-muted-foreground">
              {q || status || priority
                ? "Try adjusting your search or filters."
                : "Log the first maintenance request."}
            </p>
          </div>
        </div>
      ) : (
        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Ticket</TableHead>
                <TableHead>Location</TableHead>
                <TableHead>Category</TableHead>
                <TableHead>Priority</TableHead>
                <TableHead>Assigned</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Created</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((row) => (
                <TableRow key={row.id}>
                  <TableCell>
                    <Link
                      href={`/maintenance/${row.id}`}
                      className="font-medium hover:underline"
                    >
                      {row.ticketNumber}
                    </Link>
                    <p className="max-w-64 truncate text-xs text-muted-foreground">
                      {row.title}
                    </p>
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {row.locationLabel}
                  </TableCell>
                  <TableCell>{enumLabel(row.category)}</TableCell>
                  <TableCell>
                    <span
                      className={cn(
                        "text-sm font-medium",
                        PRIORITY_STYLES[row.priority],
                      )}
                    >
                      {enumLabel(row.priority)}
                    </span>
                  </TableCell>
                  <TableCell>
                    {row.assigneeName ?? row.vendorName ?? "—"}
                    {row.assigneeName && row.vendorName && (
                      <p className="text-xs text-muted-foreground">
                        + {row.vendorName}
                      </p>
                    )}
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant="outline"
                      className={STATUS_STYLES[row.status]}
                    >
                      {enumLabel(row.status)}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {formatDate(row.createdAt)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      {totalPages > 1 && (
        <div className="flex items-center justify-end gap-2">
          <span className="text-sm text-muted-foreground">
            Page {page} of {totalPages}
          </span>
          {page > 1 ? (
            <Button variant="outline" size="sm" asChild>
              <Link
                href={{
                  pathname: "/maintenance",
                  query: { q, status, priority, page: page - 1 },
                }}
              >
                Previous
              </Link>
            </Button>
          ) : (
            <Button variant="outline" size="sm" disabled>
              Previous
            </Button>
          )}
          {page < totalPages ? (
            <Button variant="outline" size="sm" asChild>
              <Link
                href={{
                  pathname: "/maintenance",
                  query: { q, status, priority, page: page + 1 },
                }}
              >
                Next
              </Link>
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
