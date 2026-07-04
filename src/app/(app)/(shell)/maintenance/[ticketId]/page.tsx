import type { Metadata } from "next";
import { ArrowLeft, Pencil } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { hasPermission, requirePermission } from "@/lib/auth/session";
import { prisma } from "@/lib/db";
import { formatDate, formatMoney } from "@/lib/format";
import { TicketDialog } from "@/modules/maintenance/components/ticket-dialog";
import { TicketUpdates } from "@/modules/maintenance/components/ticket-updates";
import { TicketWorkflow } from "@/modules/maintenance/components/ticket-workflow";
import type {
  BuildingOption,
  TenantPickerOption,
  TechnicianOption,
  TicketDetailDto,
  TicketUpdateRow,
  UnitPickerOption,
  VendorOption,
} from "@/modules/maintenance/types";

export const metadata: Metadata = { title: "Maintenance ticket" };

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

function enumLabel(value: string): string {
  return value
    .split("_")
    .map((part) => part.charAt(0) + part.slice(1).toLowerCase())
    .join(" ");
}

export default async function TicketDetailPage({
  params,
}: {
  params: Promise<{ ticketId: string }>;
}) {
  const { ticketId } = await params;
  const ctx = await requirePermission("maintenance:view");
  const companyId = ctx.membership.companyId;
  const currency = ctx.membership.company.currency;

  const ticket = await prisma.maintenanceTicket.findFirst({
    where: { id: ticketId, companyId },
    include: {
      building: { select: { id: true, name: true } },
      unit: { select: { id: true, unitNumber: true } },
      tenantContact: {
        select: { id: true, firstName: true, lastName: true },
      },
      requestedBy: { select: { name: true } },
      approvedBy: { select: { name: true } },
      assignee: { select: { id: true, name: true } },
      vendor: { select: { id: true, name: true } },
      updates: {
        orderBy: { createdAt: "desc" },
        take: 100,
        include: { user: { select: { name: true } } },
      },
    },
  });
  if (!ticket) notFound();

  const isEditable =
    ticket.status === "REQUESTED" || ticket.status === "APPROVED";

  const [buildingRows, unitRows, tenantRows, membershipRows, vendorRows] =
    await Promise.all([
      prisma.building.findMany({
        where: { companyId },
        select: { id: true, name: true },
        orderBy: { name: "asc" },
        take: 500,
      }),
      isEditable
        ? prisma.unit.findMany({
            where: { companyId },
            select: {
              id: true,
              buildingId: true,
              unitNumber: true,
              building: { select: { name: true } },
            },
            orderBy: [{ building: { name: "asc" } }, { unitNumber: "asc" }],
            take: 500,
          })
        : Promise.resolve([]),
      isEditable
        ? prisma.contact.findMany({
            where: { companyId, status: "ACTIVE", types: { has: "TENANT" } },
            select: { id: true, firstName: true, lastName: true },
            orderBy: [{ firstName: "asc" }],
            take: 500,
          })
        : Promise.resolve([]),
      prisma.membership.findMany({
        where: { companyId, status: "ACTIVE" },
        select: { user: { select: { id: true, name: true } } },
      }),
      prisma.vendor.findMany({
        where: { companyId, status: "ACTIVE" },
        select: { id: true, name: true, category: true },
        orderBy: { name: "asc" },
      }),
    ]);

  const dto: TicketDetailDto = {
    id: ticket.id,
    ticketNumber: ticket.ticketNumber,
    title: ticket.title,
    description: ticket.description,
    category: ticket.category,
    priority: ticket.priority,
    status: ticket.status,
    buildingId: ticket.buildingId,
    unitId: ticket.unitId,
    tenantContactId: ticket.tenantContactId,
    scheduledAt: ticket.scheduledAt?.toISOString() ?? null,
    invoiceAmount: ticket.invoiceAmount ? Number(ticket.invoiceAmount) : null,
    vendorRating: ticket.vendorRating,
  };

  const updates: TicketUpdateRow[] = ticket.updates.map((u) => ({
    id: u.id,
    content: u.content,
    isSystem: u.isSystem,
    authorName: u.user?.name ?? null,
    createdAt: u.createdAt.toISOString(),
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
  const technicians: TechnicianOption[] = membershipRows.map((m) => m.user);
  const vendors: VendorOption[] = vendorRows;

  const infoRows: [string, React.ReactNode][] = [
    ["Category", enumLabel(ticket.category)],
    ["Priority", enumLabel(ticket.priority)],
    [
      "Location",
      ticket.building ? (
        <Link
          key="loc"
          href={`/properties/${ticket.building.id}`}
          className="hover:underline"
        >
          {ticket.building.name}
          {ticket.unit ? ` · ${ticket.unit.unitNumber}` : ""}
        </Link>
      ) : (
        "—"
      ),
    ],
    [
      "Tenant",
      ticket.tenantContact ? (
        <Link
          key="tenant"
          href={`/contacts/${ticket.tenantContact.id}`}
          className="hover:underline"
        >
          {ticket.tenantContact.firstName} {ticket.tenantContact.lastName}
        </Link>
      ) : (
        "Staff request"
      ),
    ],
    ["Requested by", ticket.requestedBy?.name ?? "—"],
    ["Approved by", ticket.approvedBy?.name ?? "—"],
    ["Technician", ticket.assignee?.name ?? "—"],
    ["Vendor", ticket.vendor?.name ?? "—"],
    [
      "Scheduled",
      ticket.scheduledAt ? formatDate(ticket.scheduledAt) : "—",
    ],
    ["Started", ticket.startedAt ? formatDate(ticket.startedAt) : "—"],
    ["Completed", ticket.completedAt ? formatDate(ticket.completedAt) : "—"],
  ];
  if (dto.invoiceAmount !== null) {
    infoRows.push([
      "Invoice",
      `${formatMoney(dto.invoiceAmount, currency)}${ticket.invoiceNumber ? ` (#${ticket.invoiceNumber})` : ""}`,
    ]);
  }
  if (ticket.vendorRating) {
    infoRows.push(["Vendor rating", `${ticket.vendorRating}/5`]);
  }
  if (ticket.closedReason) {
    infoRows.push(["Reason", ticket.closedReason]);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Link
            href="/maintenance"
            className="mb-1 flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="size-3.5" />
            Maintenance
          </Link>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-semibold tracking-tight">
              {ticket.ticketNumber}
            </h1>
            <Badge variant="outline" className={STATUS_STYLES[ticket.status]}>
              {enumLabel(ticket.status)}
            </Badge>
          </div>
          <p className="mt-1 text-sm text-muted-foreground">{ticket.title}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <TicketWorkflow
            ticketId={ticket.id}
            status={ticket.status}
            hasVendor={Boolean(ticket.vendorId)}
            technicians={technicians}
            vendors={vendors}
            can={{
              approve: hasPermission(ctx, "maintenance:approve"),
              assign: hasPermission(ctx, "maintenance:assign"),
              update: hasPermission(ctx, "maintenance:update"),
              complete: hasPermission(ctx, "maintenance:complete"),
            }}
          />
          {isEditable && hasPermission(ctx, "maintenance:update") && (
            <TicketDialog
              ticket={dto}
              buildings={buildings}
              units={units}
              tenants={tenants}
              trigger={
                <Button size="sm" variant="outline">
                  <Pencil className="size-4" />
                  Edit
                </Button>
              }
            />
          )}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Details</CardTitle>
          </CardHeader>
          <CardContent>
            <dl className="space-y-2 text-sm">
              {infoRows.map(([label, value]) => (
                <div
                  key={label as string}
                  className="flex justify-between gap-4"
                >
                  <dt className="text-muted-foreground">{label}</dt>
                  <dd className="text-right font-medium">{value}</dd>
                </div>
              ))}
            </dl>
            {ticket.description && (
              <p className="mt-4 border-t pt-3 text-sm text-muted-foreground">
                {ticket.description}
              </p>
            )}
            {ticket.completionNotes && (
              <div className="mt-4 border-t pt-3">
                <p className="text-xs font-medium text-muted-foreground">
                  Completion notes
                </p>
                <p className="text-sm">{ticket.completionNotes}</p>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-base">Updates</CardTitle>
          </CardHeader>
          <CardContent>
            <TicketUpdates
              ticketId={ticket.id}
              updates={updates}
              canComment={hasPermission(ctx, "maintenance:update")}
            />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
