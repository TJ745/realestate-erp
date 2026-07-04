import type { Metadata } from "next";
import { AlarmClock, FileText, Plus, TriangleAlert } from "lucide-react";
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
import { formatDate, formatMoney } from "@/lib/format";
import { LeaseDialog } from "@/modules/leasing/components/lease-dialog";
import { LeasesToolbar } from "@/modules/leasing/components/leases-toolbar";
import { LEASE_STATUSES } from "@/modules/leasing/schemas";
import type {
  LeaseListRow,
  TenantOption,
  UnitOption,
} from "@/modules/leasing/types";

export const metadata: Metadata = { title: "Leases" };

const PAGE_SIZE = 25;
const EXPIRY_WINDOW_DAYS = 90;

const STATUS_VARIANTS: Record<string, "default" | "secondary" | "outline"> = {
  ACTIVE: "default",
  DRAFT: "outline",
  TERMINATED: "secondary",
  RENEWED: "secondary",
};

export default async function LeasesPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string; page?: string }>;
}) {
  const ctx = await requirePermission("lease:view");
  const companyId = ctx.membership.companyId;
  const currency = ctx.membership.company.currency;
  const { q, status, page: rawPage } = await searchParams;
  const page = Math.max(1, Number.parseInt(rawPage ?? "1", 10) || 1);

  const now = new Date();
  const expiryEdge = new Date(
    now.getTime() + EXPIRY_WINDOW_DAYS * 24 * 60 * 60 * 1000,
  );

  const statusFilter = LEASE_STATUSES.find((s) => s === status);
  const where = {
    companyId,
    ...(statusFilter ? { status: statusFilter } : {}),
    ...(status === "expiring"
      ? { status: "ACTIVE" as const, endDate: { gte: now, lte: expiryEdge } }
      : {}),
    ...(q
      ? {
          OR: [
            { leaseNumber: { contains: q, mode: "insensitive" as const } },
            {
              tenant: {
                OR: [
                  { firstName: { contains: q, mode: "insensitive" as const } },
                  { lastName: { contains: q, mode: "insensitive" as const } },
                ],
              },
            },
            {
              unit: {
                OR: [
                  { unitNumber: { contains: q, mode: "insensitive" as const } },
                  {
                    building: {
                      name: { contains: q, mode: "insensitive" as const },
                    },
                  },
                ],
              },
            },
          ],
        }
      : {}),
  };

  const [leases, total, activeCount, expiringCount, overdueAgg, unitRows, tenantRows] =
    await Promise.all([
      prisma.lease.findMany({
        where,
        include: {
          tenant: { select: { firstName: true, lastName: true } },
          unit: {
            select: {
              unitNumber: true,
              building: { select: { name: true } },
            },
          },
          payments: { select: { amount: true, status: true, dueDate: true } },
        },
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * PAGE_SIZE,
        take: PAGE_SIZE,
      }),
      prisma.lease.count({ where }),
      prisma.lease.count({ where: { companyId, status: "ACTIVE" } }),
      prisma.lease.count({
        where: {
          companyId,
          status: "ACTIVE",
          endDate: { gte: now, lte: expiryEdge },
        },
      }),
      prisma.rentPayment.aggregate({
        where: {
          companyId,
          status: "PENDING",
          dueDate: { lt: now },
          lease: { status: "ACTIVE" },
        },
        _sum: { amount: true },
        _count: true,
      }),
      prisma.unit.findMany({
        where: { companyId, status: { not: "OCCUPIED" } },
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
    ]);

  const rows: LeaseListRow[] = leases.map((lease) => {
    const paidAmount = lease.payments
      .filter((p) => p.status === "PAID")
      .reduce((sum, p) => sum + Number(p.amount), 0);
    const overdueCount = lease.payments.filter(
      (p) => p.status === "PENDING" && p.dueDate < now,
    ).length;
    return {
      id: lease.id,
      leaseNumber: lease.leaseNumber,
      status: lease.status,
      tenantName: `${lease.tenant.firstName} ${lease.tenant.lastName}`,
      unitLabel: `${lease.unit.building.name} · ${lease.unit.unitNumber}`,
      startDate: lease.startDate.toISOString(),
      endDate: lease.endDate.toISOString(),
      rentAmount: Number(lease.rentAmount),
      paidAmount,
      overdueCount,
      isExpired: lease.status === "ACTIVE" && lease.endDate < now,
      expiresSoon:
        lease.status === "ACTIVE" &&
        lease.endDate >= now &&
        lease.endDate <= expiryEdge,
    };
  });

  const units: UnitOption[] = unitRows.map((u) => ({
    id: u.id,
    label: `${u.building.name} · ${u.unitNumber} (${u.status.toLowerCase()})`,
    status: u.status,
  }));
  const tenants: TenantOption[] = tenantRows.map((c) => ({
    id: c.id,
    name: `${c.firstName} ${c.lastName}`,
  }));

  const overdueAmount = Number(overdueAgg._sum.amount ?? 0);
  const stats = [
    { title: "Active leases", value: activeCount, icon: FileText },
    {
      title: `Expiring ≤ ${EXPIRY_WINDOW_DAYS}d`,
      value: expiringCount,
      icon: AlarmClock,
    },
    {
      title: "Overdue rent",
      value: overdueAmount > 0 ? formatMoney(overdueAmount, currency) : "—",
      icon: TriangleAlert,
      hint:
        overdueAgg._count > 0
          ? `${overdueAgg._count} installment(s)`
          : undefined,
    },
  ];

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Leases</h1>
          <p className="text-sm text-muted-foreground">
            Agreements, renewals, and rent collection
          </p>
        </div>
        {hasPermission(ctx, "lease:create") && (
          <LeaseDialog
            units={units}
            tenants={tenants}
            trigger={
              <Button size="sm">
                <Plus className="size-4" />
                New lease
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
              {"hint" in stat && stat.hint && (
                <p className="text-xs text-muted-foreground">{stat.hint}</p>
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      <Suspense>
        <LeasesToolbar />
      </Suspense>

      {rows.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-md border border-dashed py-16 text-center">
          <FileText className="size-8 text-muted-foreground" />
          <div>
            <p className="font-medium">No leases found</p>
            <p className="text-sm text-muted-foreground">
              {q || status
                ? "Try adjusting your search or filters."
                : "Create your first lease to start collecting rent."}
            </p>
          </div>
        </div>
      ) : (
        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Lease</TableHead>
                <TableHead>Tenant</TableHead>
                <TableHead>Unit</TableHead>
                <TableHead>Term</TableHead>
                <TableHead className="text-right">Rent</TableHead>
                <TableHead className="text-right">Collected</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((row) => (
                <TableRow key={row.id}>
                  <TableCell>
                    <Link
                      href={`/leases/${row.id}`}
                      className="font-medium hover:underline"
                    >
                      {row.leaseNumber}
                    </Link>
                  </TableCell>
                  <TableCell>{row.tenantName}</TableCell>
                  <TableCell className="text-muted-foreground">
                    {row.unitLabel}
                  </TableCell>
                  <TableCell className="whitespace-nowrap text-muted-foreground">
                    {formatDate(row.startDate)} – {formatDate(row.endDate)}
                  </TableCell>
                  <TableCell className="text-right">
                    {formatMoney(row.rentAmount, currency)}
                  </TableCell>
                  <TableCell className="text-right">
                    {row.paidAmount > 0
                      ? formatMoney(row.paidAmount, currency)
                      : "—"}
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-wrap gap-1">
                      <Badge variant={STATUS_VARIANTS[row.status] ?? "outline"}>
                        {row.status.charAt(0) +
                          row.status.slice(1).toLowerCase()}
                      </Badge>
                      {row.isExpired && (
                        <Badge
                          variant="outline"
                          className="border-red-400/40 text-red-400"
                        >
                          Expired
                        </Badge>
                      )}
                      {row.expiresSoon && !row.isExpired && (
                        <Badge
                          variant="outline"
                          className="border-amber-400/40 text-amber-400"
                        >
                          Expiring
                        </Badge>
                      )}
                      {row.overdueCount > 0 && (
                        <Badge
                          variant="outline"
                          className="border-red-400/40 text-red-400"
                        >
                          {row.overdueCount} overdue
                        </Badge>
                      )}
                    </div>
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
                href={{ pathname: "/leases", query: { q, status, page: page - 1 } }}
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
                href={{ pathname: "/leases", query: { q, status, page: page + 1 } }}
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
