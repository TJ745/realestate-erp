import type { Metadata } from "next";
import { Building, DoorOpen, FileText, FolderOpen, Home, Star, Wallet, Wrench } from "lucide-react";
import { redirect } from "next/navigation";

import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { StatCard } from "@/components/stat-card";
import { requireCompany } from "@/lib/auth/session";
import { ACCENT, type ColorKey } from "@/lib/module-colors";
import { cn } from "@/lib/utils";
import { formatDate, formatMoney } from "@/lib/format";
import { OwnerApproveButton } from "@/modules/portal/components/owner-approve-button";
import { PortalRequestDialog } from "@/modules/portal/components/portal-request-dialog";
import {
  getOwnerData,
  getPortalDocuments,
  getTenantData,
  getVendorData,
  type PortalTicket,
} from "@/modules/portal/queries";
import { TICKET_STATUS_STYLES } from "@/modules/maintenance/status-styles";

export const metadata: Metadata = { title: "Portal" };

const PAYMENT_STYLES: Record<string, string> = {
  PAID: "border-emerald-400/40 text-emerald-400",
  PENDING: "",
  BOUNCED: "border-red-400/40 text-red-400",
  CANCELLED: "text-muted-foreground",
};

function enumLabel(value: string): string {
  return value
    .split("_")
    .map((part) => part.charAt(0) + part.slice(1).toLowerCase())
    .join(" ");
}

function TicketsTable({
  tickets,
  approvable,
}: {
  tickets: PortalTicket[];
  approvable?: boolean;
}) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Ticket</TableHead>
          <TableHead>Location</TableHead>
          <TableHead>Status</TableHead>
          <TableHead>Raised</TableHead>
          {approvable && <TableHead className="w-28" />}
        </TableRow>
      </TableHeader>
      <TableBody>
        {tickets.map((ticket) => (
          <TableRow key={ticket.id}>
            <TableCell>
              <span className="font-medium">{ticket.ticketNumber}</span>
              <p className="max-w-64 truncate text-xs text-muted-foreground">
                {ticket.title}
              </p>
            </TableCell>
            <TableCell className="text-muted-foreground">
              {ticket.locationLabel || "—"}
            </TableCell>
            <TableCell>
              <Badge variant="outline" className={TICKET_STATUS_STYLES[ticket.status]}>
                {enumLabel(ticket.status)}
              </Badge>
            </TableCell>
            <TableCell className="text-muted-foreground">
              {formatDate(ticket.createdAt)}
            </TableCell>
            {approvable && (
              <TableCell>
                {ticket.status === "REQUESTED" && (
                  <OwnerApproveButton ticketId={ticket.id} />
                )}
              </TableCell>
            )}
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

export default async function PortalPage() {
  const ctx = await requireCompany();
  const { contactId, vendorId } = ctx.membership;
  if (!contactId && !vendorId) redirect("/dashboard");
  const companyId = ctx.membership.companyId;
  const currency = ctx.membership.company.currency;
  const roleName = ctx.membership.role.name;

  const isTenant = Boolean(contactId) && roleName === "Tenant (Portal)";
  const isOwner = Boolean(contactId) && roleName === "Owner (Portal)";
  const portalColor: ColorKey = vendorId ? "rose" : isOwner ? "purple" : "orange";
  const accent = ACCENT[portalColor];

  const [tenant, owner, vendor] = await Promise.all([
    isTenant ? getTenantData(companyId, contactId!) : null,
    isOwner ? getOwnerData(companyId, contactId!) : null,
    vendorId ? getVendorData(companyId, vendorId) : null,
  ]);
  const documents = contactId
    ? await getPortalDocuments(
        companyId,
        contactId,
        tenant?.leases.map((l) => l.id) ?? [],
      )
    : [];

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <div className={cn("flex size-10 items-center justify-center rounded-lg", accent.iconBg)}>
          <Home className={cn("size-5", accent.icon)} />
        </div>
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            Welcome, {ctx.user.name.split(" ")[0]}
          </h1>
          <p className="text-sm text-muted-foreground">
            Everything about your{" "}
            {vendor ? "jobs" : isOwner ? "properties" : "tenancy"} in one
            place.
          </p>
        </div>
      </div>

      {/* ---------- Tenant ---------- */}
      {tenant && (
        <>
          {tenant.leases.map((lease) => (
            <Card key={lease.id}>
              <CardHeader className="flex flex-row items-center justify-between space-y-0">
                <CardTitle className="flex items-center gap-2 text-base">
                  <FileText className={cn("size-4", accent.icon)} />
                  {lease.unitLabel}
                  <Badge
                    variant={lease.status === "ACTIVE" ? "default" : "outline"}
                  >
                    {enumLabel(lease.status)}
                  </Badge>
                </CardTitle>
                <span className="text-sm text-muted-foreground">
                  {lease.leaseNumber} · {formatDate(lease.startDate)} –{" "}
                  {formatDate(lease.endDate)} ·{" "}
                  {formatMoney(lease.rentAmount, currency)}
                </span>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-10">#</TableHead>
                      <TableHead>Due</TableHead>
                      <TableHead className="text-right">Amount</TableHead>
                      <TableHead>Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {lease.payments.map((payment) => (
                      <TableRow
                        key={payment.id}
                        className={cn(
                          payment.status === "CANCELLED" && "opacity-50",
                        )}
                      >
                        <TableCell className="text-muted-foreground">
                          {payment.sequence}
                        </TableCell>
                        <TableCell
                          className={cn(
                            payment.isOverdue && "font-medium text-red-400",
                          )}
                        >
                          {formatDate(payment.dueDate)}
                          {payment.isOverdue && " · overdue"}
                        </TableCell>
                        <TableCell className="text-right font-medium">
                          {formatMoney(payment.amount, currency)}
                        </TableCell>
                        <TableCell>
                          <Badge
                            variant="outline"
                            className={PAYMENT_STYLES[payment.status]}
                          >
                            {enumLabel(payment.status)}
                          </Badge>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          ))}

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0">
              <CardTitle className="flex items-center gap-2 text-base">
                <Wrench className={cn("size-4", accent.icon)} />
                Maintenance requests
              </CardTitle>
              {tenant.leases.some((l) => l.status === "ACTIVE") && (
                <PortalRequestDialog
                  leases={tenant.leases
                    .filter((l) => l.status === "ACTIVE")
                    .map((l) => ({ id: l.id, label: l.unitLabel }))}
                />
              )}
            </CardHeader>
            <CardContent>
              {tenant.tickets.length === 0 ? (
                <EmptyState
                  icon={Wrench}
                  title="No requests yet"
                  description="Raise one and we'll take it from there."
                  className="py-6"
                />
              ) : (
                <TicketsTable tickets={tenant.tickets} />
              )}
            </CardContent>
          </Card>
        </>
      )}

      {/* ---------- Owner ---------- */}
      {owner && (
        <>
          <div className="grid gap-4 sm:grid-cols-3">
            <StatCard
              icon={Wallet}
              label="Rent collected (YTD)"
              value={formatMoney(owner.rentCollectedYtd, currency)}
              hint={`${owner.rentPaymentsYtd} payment${owner.rentPaymentsYtd === 1 ? "" : "s"}`}
              color={portalColor}
            />
            <StatCard
              icon={Building}
              label="Occupancy"
              value={owner.occupancyPct !== null ? `${owner.occupancyPct}%` : "—"}
              color={portalColor}
            />
            <StatCard
              icon={DoorOpen}
              label="My units"
              value={owner.units.length}
              color={portalColor}
            />
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Building className={cn("size-4", accent.icon)} />
                My units
              </CardTitle>
            </CardHeader>
            <CardContent>
              {owner.units.length === 0 ? (
                <EmptyState
                  icon={Building}
                  title="No units registered to you yet"
                  className="py-6"
                />
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Unit</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Rent / yr</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {owner.units.map((unit) => (
                      <TableRow key={unit.id}>
                        <TableCell className="font-medium">
                          {unit.label}
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline">
                            {enumLabel(unit.status)}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          {unit.rentPrice !== null
                            ? formatMoney(unit.rentPrice, currency)
                            : "—"}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Wrench className={cn("size-4", accent.icon)} />
                Maintenance on my properties
              </CardTitle>
            </CardHeader>
            <CardContent>
              {owner.tickets.length === 0 ? (
                <EmptyState
                  icon={Wrench}
                  title="Nothing open right now"
                  className="py-6"
                />
              ) : (
                <TicketsTable tickets={owner.tickets} approvable />
              )}
            </CardContent>
          </Card>
        </>
      )}

      {/* ---------- Vendor ---------- */}
      {vendor && (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0">
            <CardTitle className="flex items-center gap-2 text-base">
              <Wrench className={cn("size-4", accent.icon)} />
              My jobs
            </CardTitle>
            {vendor.avgRating !== null && (
              <span className="flex items-center gap-1 text-sm">
                <Star className="size-4 fill-amber-400 text-amber-400" />
                {vendor.avgRating.toFixed(1)} avg rating
              </span>
            )}
          </CardHeader>
          <CardContent>
            {vendor.tickets.length === 0 ? (
              <EmptyState icon={Wrench} title="No jobs assigned yet" className="py-6" />
            ) : (
              <TicketsTable tickets={vendor.tickets} />
            )}
          </CardContent>
        </Card>
      )}

      {/* ---------- Documents ---------- */}
      {documents.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <FolderOpen className="size-4" />
              My documents
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="divide-y">
              {documents.map((doc) => (
                <li
                  key={doc.id}
                  className="flex items-center justify-between gap-3 py-2"
                >
                  <a
                    href={doc.fileUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="min-w-0 flex-1 truncate text-sm font-medium hover:underline"
                  >
                    {doc.name}
                  </a>
                  <Badge variant="outline">{enumLabel(doc.category)}</Badge>
                  {doc.expiryDate && (
                    <span className="text-xs text-muted-foreground">
                      expires {formatDate(doc.expiryDate)}
                    </span>
                  )}
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
