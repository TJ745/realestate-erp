import type { Metadata } from "next";
import { BadgeDollarSign, Handshake, Plus, Trophy } from "lucide-react";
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
import { SaleDialog } from "@/modules/sales/components/sale-dialog";
import { SalesToolbar } from "@/modules/sales/components/sales-toolbar";
import { SALE_STATUSES } from "@/modules/sales/schemas";
import type {
  AgentOption,
  BuyerOption,
  LeadOption,
  SaleListRow,
  SaleUnitOption,
} from "@/modules/sales/types";

export const metadata: Metadata = { title: "Sales" };

const PAGE_SIZE = 25;

const STATUS_STYLES: Record<string, string> = {
  OFFER: "",
  NEGOTIATION: "border-amber-400/40 text-amber-400",
  AGREED: "border-sky-400/40 text-sky-400",
  COMPLETED: "border-emerald-400/40 text-emerald-400",
  CANCELLED: "text-muted-foreground",
};

export default async function SalesPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string; page?: string }>;
}) {
  const ctx = await requirePermission("sale:view");
  const companyId = ctx.membership.companyId;
  const currency = ctx.membership.company.currency;
  const { q, status, page: rawPage } = await searchParams;
  const page = Math.max(1, Number.parseInt(rawPage ?? "1", 10) || 1);

  const statusFilter = SALE_STATUSES.find((s) => s === status);
  const where = {
    companyId,
    ...(statusFilter ? { status: statusFilter } : {}),
    ...(q
      ? {
          OR: [
            { saleNumber: { contains: q, mode: "insensitive" as const } },
            {
              buyer: {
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

  const [
    sales,
    total,
    pipelineAgg,
    agreedAgg,
    completedAgg,
    commissionAgg,
    unitRows,
    buyerRows,
    membershipRows,
    leadRows,
  ] = await Promise.all([
    prisma.sale.findMany({
      where,
      include: {
        buyer: { select: { firstName: true, lastName: true } },
        unit: {
          select: { unitNumber: true, building: { select: { name: true } } },
        },
        agent: { select: { name: true } },
        payments: { select: { amount: true, status: true } },
      },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
    prisma.sale.count({ where }),
    prisma.sale.aggregate({
      where: { companyId, status: { in: ["OFFER", "NEGOTIATION"] } },
      _sum: { offerPrice: true },
      _count: true,
    }),
    prisma.sale.aggregate({
      where: { companyId, status: "AGREED" },
      _sum: { agreedPrice: true },
      _count: true,
    }),
    prisma.sale.aggregate({
      where: { companyId, status: "COMPLETED" },
      _sum: { agreedPrice: true },
      _count: true,
    }),
    prisma.sale.aggregate({
      where: { companyId, status: { in: ["AGREED", "COMPLETED"] } },
      _sum: { commissionAmount: true },
    }),
    prisma.unit.findMany({
      where: { companyId },
      select: {
        id: true,
        unitNumber: true,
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
    prisma.membership.findMany({
      where: { companyId, status: "ACTIVE" },
      select: { user: { select: { id: true, name: true } } },
    }),
    prisma.lead.findMany({
      where: { companyId, stage: { notIn: ["LOST"] } },
      select: { id: true, title: true },
      orderBy: { createdAt: "desc" },
      take: 200,
    }),
  ]);

  const rows: SaleListRow[] = sales.map((sale) => ({
    id: sale.id,
    saleNumber: sale.saleNumber,
    status: sale.status,
    buyerName: `${sale.buyer.firstName} ${sale.buyer.lastName}`,
    unitLabel: `${sale.unit.building.name} · ${sale.unit.unitNumber}`,
    agentName: sale.agent?.name ?? null,
    offerPrice: Number(sale.offerPrice),
    agreedPrice: sale.agreedPrice ? Number(sale.agreedPrice) : null,
    paidAmount: sale.payments
      .filter((p) => p.status === "PAID")
      .reduce((sum, p) => sum + Number(p.amount), 0),
    createdAt: sale.createdAt.toISOString(),
  }));

  const units: SaleUnitOption[] = unitRows.map((u) => ({
    id: u.id,
    label: `${u.building.name} · ${u.unitNumber}`,
  }));
  const buyers: BuyerOption[] = buyerRows.map((c) => ({
    id: c.id,
    name: `${c.firstName} ${c.lastName}`,
  }));
  const agents: AgentOption[] = membershipRows.map((m) => m.user);
  const leads: LeadOption[] = leadRows;

  const stats = [
    {
      title: "Open pipeline",
      value: formatMoney(Number(pipelineAgg._sum.offerPrice ?? 0), currency),
      hint: `${pipelineAgg._count} offer(s)`,
      icon: Handshake,
    },
    {
      title: "Agreed",
      value: formatMoney(Number(agreedAgg._sum.agreedPrice ?? 0), currency),
      hint: `${agreedAgg._count} sale(s)`,
      icon: BadgeDollarSign,
    },
    {
      title: "Completed",
      value: formatMoney(Number(completedAgg._sum.agreedPrice ?? 0), currency),
      hint: `${completedAgg._count} closed · commission ${formatMoney(Number(commissionAgg._sum.commissionAmount ?? 0), currency)}`,
      icon: Trophy,
    },
  ];

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Sales</h1>
          <p className="text-sm text-muted-foreground">
            Offers, negotiations, contracts, and commission
          </p>
        </div>
        {hasPermission(ctx, "sale:create") && (
          <SaleDialog
            units={units}
            buyers={buyers}
            agents={agents}
            leads={leads}
            trigger={
              <Button size="sm">
                <Plus className="size-4" />
                New offer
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
              <p className="text-xs text-muted-foreground">{stat.hint}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <Suspense>
        <SalesToolbar />
      </Suspense>

      {rows.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-md border border-dashed py-16 text-center">
          <Handshake className="size-8 text-muted-foreground" />
          <div>
            <p className="font-medium">No sales found</p>
            <p className="text-sm text-muted-foreground">
              {q || status
                ? "Try adjusting your search or filters."
                : "Create your first offer to start the sales pipeline."}
            </p>
          </div>
        </div>
      ) : (
        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Sale</TableHead>
                <TableHead>Buyer</TableHead>
                <TableHead>Unit</TableHead>
                <TableHead>Agent</TableHead>
                <TableHead className="text-right">Price</TableHead>
                <TableHead className="text-right">Collected</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Created</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((row) => (
                <TableRow key={row.id}>
                  <TableCell>
                    <Link
                      href={`/sales/${row.id}`}
                      className="font-medium hover:underline"
                    >
                      {row.saleNumber}
                    </Link>
                  </TableCell>
                  <TableCell>{row.buyerName}</TableCell>
                  <TableCell className="text-muted-foreground">
                    {row.unitLabel}
                  </TableCell>
                  <TableCell>{row.agentName ?? "—"}</TableCell>
                  <TableCell className="text-right">
                    {formatMoney(row.agreedPrice ?? row.offerPrice, currency)}
                    {row.agreedPrice === null && (
                      <span className="text-xs text-muted-foreground">
                        {" "}
                        (offer)
                      </span>
                    )}
                  </TableCell>
                  <TableCell className="text-right">
                    {row.paidAmount > 0
                      ? formatMoney(row.paidAmount, currency)
                      : "—"}
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant="outline"
                      className={STATUS_STYLES[row.status]}
                    >
                      {row.status.charAt(0) + row.status.slice(1).toLowerCase()}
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
                href={{ pathname: "/sales", query: { q, status, page: page - 1 } }}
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
                href={{ pathname: "/sales", query: { q, status, page: page + 1 } }}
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
