import type { Metadata } from "next";
import { ArrowLeft, Banknote, FileText, Pencil } from "lucide-react";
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
import { LeaseDialog } from "@/modules/leasing/components/lease-dialog";
import { LeaseLifecycle } from "@/modules/leasing/components/lease-lifecycle";
import { PaymentsTable } from "@/modules/leasing/components/payments-table";
import type {
  LeaseDetailDto,
  RentPaymentRow,
  TenantOption,
  UnitOption,
} from "@/modules/leasing/types";

export const metadata: Metadata = { title: "Lease" };

const FREQUENCY_LABELS: Record<string, string> = {
  MONTHLY: "Monthly",
  QUARTERLY: "Quarterly",
  SEMI_ANNUAL: "Semi-annual",
  ANNUAL: "Annual",
};

export default async function LeaseDetailPage({
  params,
}: {
  params: Promise<{ leaseId: string }>;
}) {
  const { leaseId } = await params;
  const ctx = await requirePermission("lease:view");
  const companyId = ctx.membership.companyId;
  const currency = ctx.membership.company.currency;

  const lease = await prisma.lease.findFirst({
    where: { id: leaseId, companyId },
    include: {
      tenant: { select: { id: true, firstName: true, lastName: true } },
      unit: {
        select: {
          id: true,
          unitNumber: true,
          building: { select: { id: true, name: true } },
        },
      },
      renewedFrom: { select: { id: true, leaseNumber: true } },
      renewedTo: { select: { id: true, leaseNumber: true } },
      payments: { orderBy: { sequence: "asc" } },
    },
  });
  if (!lease) notFound();

  const isDraft = lease.status === "DRAFT";
  const [unitRows, tenantRows] = isDraft
    ? await Promise.all([
        prisma.unit.findMany({
          where: {
            companyId,
            OR: [{ status: { not: "OCCUPIED" } }, { id: lease.unitId }],
          },
          select: {
            id: true,
            unitNumber: true,
            status: true,
            building: { select: { name: true } },
          },
          orderBy: [{ building: { name: "asc" } }, { unitNumber: "asc" }],
          take: 500,
        }),
        prisma.contact.findMany({
          where: { companyId, status: "ACTIVE" },
          select: { id: true, firstName: true, lastName: true },
          orderBy: [{ firstName: "asc" }],
          take: 500,
        }),
      ])
    : [[], []];

  const now = new Date();
  const dto: LeaseDetailDto = {
    id: lease.id,
    leaseNumber: lease.leaseNumber,
    status: lease.status,
    unitId: lease.unitId,
    tenantId: lease.tenantId,
    startDate: lease.startDate.toISOString(),
    endDate: lease.endDate.toISOString(),
    rentAmount: Number(lease.rentAmount),
    paymentFrequency: lease.paymentFrequency,
    securityDeposit: lease.securityDeposit
      ? Number(lease.securityDeposit)
      : null,
    commissionAmount: lease.commissionAmount
      ? Number(lease.commissionAmount)
      : null,
    noticePeriodDays: lease.noticePeriodDays,
    notes: lease.notes,
  };

  const payments: RentPaymentRow[] = lease.payments.map((p) => ({
    id: p.id,
    sequence: p.sequence,
    dueDate: p.dueDate.toISOString(),
    amount: Number(p.amount),
    method: p.method,
    chequeNumber: p.chequeNumber,
    bankName: p.bankName,
    status: p.status,
    paidAt: p.paidAt?.toISOString() ?? null,
    reference: p.reference,
    notes: p.notes,
    isOverdue: p.status === "PENDING" && p.dueDate < now,
  }));

  const units: UnitOption[] = unitRows.map((u) => ({
    id: u.id,
    label: `${u.building.name} · ${u.unitNumber} (${u.status.toLowerCase()})`,
    status: u.status,
  }));
  const tenants: TenantOption[] = tenantRows.map((c) => ({
    id: c.id,
    name: `${c.firstName} ${c.lastName}`,
  }));

  const paidTotal = payments
    .filter((p) => p.status === "PAID")
    .reduce((sum, p) => sum + p.amount, 0);
  const isExpired = lease.status === "ACTIVE" && lease.endDate < now;

  const infoRows: [string, React.ReactNode][] = [
    [
      "Tenant",
      <Link
        key="tenant"
        href={`/contacts/${lease.tenant.id}`}
        className="hover:underline"
      >
        {lease.tenant.firstName} {lease.tenant.lastName}
      </Link>,
    ],
    [
      "Unit",
      <Link
        key="unit"
        href={`/properties/${lease.unit.building.id}`}
        className="hover:underline"
      >
        {lease.unit.building.name} · {lease.unit.unitNumber}
      </Link>,
    ],
    [
      "Term",
      `${formatDate(lease.startDate)} – ${formatDate(lease.endDate)}`,
    ],
    ["Rent (term)", formatMoney(dto.rentAmount, currency)],
    ["Payments", FREQUENCY_LABELS[lease.paymentFrequency]],
    [
      "Deposit",
      dto.securityDeposit !== null
        ? formatMoney(dto.securityDeposit, currency)
        : "—",
    ],
    [
      "Commission",
      dto.commissionAmount !== null
        ? formatMoney(dto.commissionAmount, currency)
        : "—",
    ],
    ["Notice period", `${lease.noticePeriodDays} days`],
    [
      "Collected",
      `${formatMoney(paidTotal, currency)} of ${formatMoney(dto.rentAmount, currency)}`,
    ],
  ];
  if (lease.renewedFrom) {
    infoRows.push([
      "Renews",
      <Link
        key="from"
        href={`/leases/${lease.renewedFrom.id}`}
        className="hover:underline"
      >
        {lease.renewedFrom.leaseNumber}
      </Link>,
    ]);
  }
  if (lease.renewedTo) {
    infoRows.push([
      "Renewed by",
      <Link
        key="to"
        href={`/leases/${lease.renewedTo.id}`}
        className="hover:underline"
      >
        {lease.renewedTo.leaseNumber}
      </Link>,
    ]);
  }
  if (lease.terminatedAt) {
    infoRows.push([
      "Terminated",
      `${formatDate(lease.terminatedAt)}${lease.terminationReason ? ` — ${lease.terminationReason}` : ""}`,
    ]);
  }

  const canUpdate = hasPermission(ctx, "lease:update");

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Link
            href="/leases"
            className="mb-1 flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="size-3.5" />
            Leases
          </Link>
          <div className="flex items-center gap-2">
            <div className="flex size-9 items-center justify-center rounded-lg bg-violet-500/10">
              <FileText className="size-4.5 text-violet-400" />
            </div>
            <h1 className="text-2xl font-semibold tracking-tight">
              {lease.leaseNumber}
            </h1>
            <Badge
              variant={lease.status === "ACTIVE" ? "default" : "secondary"}
            >
              {lease.status.charAt(0) + lease.status.slice(1).toLowerCase()}
            </Badge>
            {isExpired && (
              <Badge
                variant="outline"
                className="border-red-400/40 text-red-400"
              >
                Expired
              </Badge>
            )}
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <LeaseLifecycle
            leaseId={lease.id}
            leaseNumber={lease.leaseNumber}
            status={lease.status}
            endDate={lease.endDate.toISOString()}
            rentAmount={dto.rentAmount}
            paymentFrequency={lease.paymentFrequency}
            canUpdate={canUpdate}
            canDelete={hasPermission(ctx, "lease:delete")}
            canTerminate={hasPermission(ctx, "lease:terminate")}
            canRenew={hasPermission(ctx, "lease:renew")}
            hasRenewal={Boolean(lease.renewedTo)}
          />
          {isDraft && canUpdate && (
            <LeaseDialog
              lease={dto}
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
                <div key={label as string} className="flex justify-between gap-4">
                  <dt className="text-muted-foreground">{label}</dt>
                  <dd className="text-right font-medium">{value}</dd>
                </div>
              ))}
            </dl>
            {lease.notes && (
              <p className="mt-4 border-t pt-3 text-sm text-muted-foreground">
                {lease.notes}
              </p>
            )}
          </CardContent>
        </Card>

        <div className="space-y-3 lg:col-span-2">
          <h2 className="flex items-center gap-2 text-base font-semibold">
            <Banknote className="size-4 text-violet-400" />
            Rent schedule ({payments.length} installments)
          </h2>
          <PaymentsTable
            payments={payments}
            currency={currency}
            canManage={canUpdate && lease.status !== "DRAFT"}
          />
          {isDraft && (
            <p className="text-xs text-muted-foreground">
              Schedule is locked in when the lease is activated — edit the
              draft to regenerate it.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
