import type { Metadata } from "next";
import { ArrowLeft, Handshake, Pencil } from "lucide-react";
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
import { SaleDialog } from "@/modules/sales/components/sale-dialog";
import { SaleLifecycle } from "@/modules/sales/components/sale-lifecycle";
import { SalePaymentsTable } from "@/modules/sales/components/sale-payments-table";
import type {
  AgentOption,
  BuyerOption,
  LeadOption,
  SaleDetailDto,
  SalePaymentRow,
  SaleUnitOption,
} from "@/modules/sales/types";

export const metadata: Metadata = { title: "Sale" };

const STATUS_STYLES: Record<string, string> = {
  OFFER: "",
  NEGOTIATION: "border-amber-400/40 text-amber-400",
  AGREED: "border-sky-400/40 text-sky-400",
  COMPLETED: "border-emerald-400/40 text-emerald-400",
  CANCELLED: "text-muted-foreground",
};

export default async function SaleDetailPage({
  params,
}: {
  params: Promise<{ saleId: string }>;
}) {
  const { saleId } = await params;
  const ctx = await requirePermission("sale:view");
  const companyId = ctx.membership.companyId;
  const currency = ctx.membership.company.currency;

  const sale = await prisma.sale.findFirst({
    where: { id: saleId, companyId },
    include: {
      buyer: { select: { id: true, firstName: true, lastName: true } },
      unit: {
        select: {
          id: true,
          unitNumber: true,
          building: { select: { id: true, name: true } },
        },
      },
      lead: { select: { id: true, title: true } },
      agent: { select: { id: true, name: true } },
      payments: { orderBy: { sequence: "asc" } },
    },
  });
  if (!sale) notFound();

  const isEditable = sale.status === "OFFER" || sale.status === "NEGOTIATION";
  const [unitRows, buyerRows, membershipRows, leadRows] = isEditable
    ? await Promise.all([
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
      ])
    : [[], [], [], []];

  const now = new Date();
  const dto: SaleDetailDto = {
    id: sale.id,
    saleNumber: sale.saleNumber,
    status: sale.status,
    unitId: sale.unitId,
    buyerId: sale.buyerId,
    leadId: sale.leadId,
    agentId: sale.agentId,
    offerPrice: Number(sale.offerPrice),
    agreedPrice: sale.agreedPrice ? Number(sale.agreedPrice) : null,
    commissionRate: sale.commissionRate ? Number(sale.commissionRate) : null,
    commissionAmount: sale.commissionAmount
      ? Number(sale.commissionAmount)
      : null,
    agreementDate: sale.agreementDate?.toISOString() ?? null,
    completionDate: sale.completionDate?.toISOString() ?? null,
    cancelledAt: sale.cancelledAt?.toISOString() ?? null,
    cancellationReason: sale.cancellationReason,
    notes: sale.notes,
  };

  const payments: SalePaymentRow[] = sale.payments.map((p) => ({
    id: p.id,
    sequence: p.sequence,
    label: p.label,
    dueDate: p.dueDate.toISOString(),
    amount: Number(p.amount),
    method: p.method,
    chequeNumber: p.chequeNumber,
    bankName: p.bankName,
    status: p.status,
    paidAt: p.paidAt?.toISOString() ?? null,
    reference: p.reference,
    isOverdue: p.status === "PENDING" && p.dueDate < now,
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

  const paidTotal = payments
    .filter((p) => p.status === "PAID")
    .reduce((sum, p) => sum + p.amount, 0);
  const price = dto.agreedPrice ?? dto.offerPrice;

  const infoRows: [string, React.ReactNode][] = [
    [
      "Buyer",
      <Link
        key="buyer"
        href={`/contacts/${sale.buyer.id}`}
        className="hover:underline"
      >
        {sale.buyer.firstName} {sale.buyer.lastName}
      </Link>,
    ],
    [
      "Unit",
      <Link
        key="unit"
        href={`/properties/${sale.unit.building.id}`}
        className="hover:underline"
      >
        {sale.unit.building.name} · {sale.unit.unitNumber}
      </Link>,
    ],
    ["Offer price", formatMoney(dto.offerPrice, currency)],
    [
      "Agreed price",
      dto.agreedPrice !== null ? formatMoney(dto.agreedPrice, currency) : "—",
    ],
    [
      "Commission",
      dto.commissionAmount !== null
        ? `${formatMoney(dto.commissionAmount, currency)}${dto.commissionRate !== null ? ` (${dto.commissionRate}%)` : ""}`
        : dto.commissionRate !== null
          ? `${dto.commissionRate}%`
          : "—",
    ],
    [
      "Collected",
      `${formatMoney(paidTotal, currency)} of ${formatMoney(price, currency)}`,
    ],
    ["Agent", sale.agent?.name ?? "—"],
  ];
  if (sale.lead) {
    infoRows.push([
      "Source lead",
      <Link
        key="lead"
        href={`/leads/${sale.lead.id}`}
        className="hover:underline"
      >
        {sale.lead.title}
      </Link>,
    ]);
  }
  if (dto.agreementDate) {
    infoRows.push(["Agreed on", formatDate(dto.agreementDate)]);
  }
  if (dto.completionDate) {
    infoRows.push(["Completed on", formatDate(dto.completionDate)]);
  }
  if (dto.cancelledAt) {
    infoRows.push([
      "Cancelled",
      `${formatDate(dto.cancelledAt)}${dto.cancellationReason ? ` — ${dto.cancellationReason}` : ""}`,
    ]);
  }

  const canUpdate = hasPermission(ctx, "sale:update");

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Link
            href="/sales"
            className="mb-1 flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="size-3.5" />
            Sales
          </Link>
          <div className="flex items-center gap-2">
            <div className="flex size-9 items-center justify-center rounded-lg bg-amber-500/10">
              <Handshake className="size-4.5 text-amber-400" />
            </div>
            <h1 className="text-2xl font-semibold tracking-tight">
              {sale.saleNumber}
            </h1>
            <Badge variant="outline" className={STATUS_STYLES[sale.status]}>
              {sale.status.charAt(0) + sale.status.slice(1).toLowerCase()}
            </Badge>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <SaleLifecycle
            saleId={sale.id}
            saleNumber={sale.saleNumber}
            status={sale.status}
            offerPrice={dto.offerPrice}
            commissionRate={dto.commissionRate}
            canUpdate={canUpdate}
            canApprove={hasPermission(ctx, "sale:approve")}
            canDelete={hasPermission(ctx, "sale:delete")}
          />
          {isEditable && canUpdate && (
            <SaleDialog
              sale={dto}
              units={units}
              buyers={buyers}
              agents={agents}
              leads={leads}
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
            {sale.notes && (
              <p className="mt-4 border-t pt-3 text-sm text-muted-foreground">
                {sale.notes}
              </p>
            )}
          </CardContent>
        </Card>

        <div className="lg:col-span-2">
          <SalePaymentsTable
            saleId={sale.id}
            payments={payments}
            currency={currency}
            canManage={canUpdate && sale.status !== "CANCELLED"}
          />
        </div>
      </div>
    </div>
  );
}
