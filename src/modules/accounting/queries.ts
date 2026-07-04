import "server-only";

import { prisma } from "@/lib/db";
import type {
  ExpenseRow,
  IncomeRow,
  MonthlyFlow,
} from "@/modules/accounting/types";

/**
 * Cash-basis income ledger, derived from money already recorded elsewhere:
 * paid rent installments, paid sale payments, and paid invoices. Nothing
 * is stored twice, so the ledger can never drift out of sync.
 */
export async function getIncomeRows(
  companyId: string,
  range?: { from?: Date; to?: Date },
): Promise<IncomeRow[]> {
  const paidAt = {
    ...(range?.from ? { gte: range.from } : {}),
    ...(range?.to ? { lte: range.to } : {}),
  };
  const paidFilter = Object.keys(paidAt).length > 0 ? { paidAt } : {};

  const [rentPayments, salePayments, invoices] = await Promise.all([
    prisma.rentPayment.findMany({
      where: { companyId, status: "PAID", ...paidFilter },
      include: {
        lease: {
          select: {
            id: true,
            leaseNumber: true,
            tenant: { select: { firstName: true, lastName: true } },
            unit: {
              select: {
                unitNumber: true,
                building: { select: { name: true } },
              },
            },
          },
        },
      },
      orderBy: { paidAt: "desc" },
      take: 500,
    }),
    prisma.salePayment.findMany({
      where: { companyId, status: "PAID", ...paidFilter },
      include: {
        sale: {
          select: {
            id: true,
            saleNumber: true,
            buyer: { select: { firstName: true, lastName: true } },
          },
        },
      },
      orderBy: { paidAt: "desc" },
      take: 500,
    }),
    prisma.invoice.findMany({
      where: { companyId, status: "PAID", ...paidFilter },
      include: {
        contact: { select: { firstName: true, lastName: true } },
      },
      orderBy: { paidAt: "desc" },
      take: 500,
    }),
  ]);

  const rows: IncomeRow[] = [
    ...rentPayments.map((p): IncomeRow => ({
      id: `rent-${p.id}`,
      source: "RENT",
      description: `Rent ${p.lease.leaseNumber} · installment #${p.sequence} (${p.lease.unit.building.name} · ${p.lease.unit.unitNumber})`,
      counterparty: `${p.lease.tenant.firstName} ${p.lease.tenant.lastName}`,
      paidAt: (p.paidAt ?? p.dueDate).toISOString(),
      amount: Number(p.amount),
      reference: p.reference,
      href: `/leases/${p.lease.id}`,
    })),
    ...salePayments.map((p): IncomeRow => ({
      id: `sale-${p.id}`,
      source: "SALE",
      description: `Sale ${p.sale.saleNumber}${p.label ? ` · ${p.label}` : ` · payment #${p.sequence}`}`,
      counterparty: `${p.sale.buyer.firstName} ${p.sale.buyer.lastName}`,
      paidAt: (p.paidAt ?? p.dueDate).toISOString(),
      amount: Number(p.amount),
      reference: p.reference,
      href: `/sales/${p.sale.id}`,
    })),
    ...invoices.map((i): IncomeRow => ({
      id: `invoice-${i.id}`,
      source: "INVOICE",
      description: `${i.invoiceNumber}${i.title ? ` · ${i.title}` : ""}`,
      counterparty: `${i.contact.firstName} ${i.contact.lastName}`,
      paidAt: (i.paidAt ?? i.dueDate).toISOString(),
      amount: Number(i.total),
      reference: i.paymentReference,
      href: "/accounting/invoices",
    })),
  ];

  return rows.sort(
    (a, b) => new Date(b.paidAt).getTime() - new Date(a.paidAt).getTime(),
  );
}

/**
 * Expense rows: manual expenses plus read-only rows derived from invoiced
 * maintenance tickets (their cost is real spend but lives on the ticket).
 */
export async function getExpenseRows(companyId: string): Promise<ExpenseRow[]> {
  const [expenses, tickets] = await Promise.all([
    prisma.expense.findMany({
      where: { companyId },
      include: {
        vendor: { select: { id: true, name: true } },
        building: { select: { id: true, name: true } },
      },
      orderBy: { expenseDate: "desc" },
      take: 500,
    }),
    prisma.maintenanceTicket.findMany({
      where: { companyId, invoiceAmount: { not: null } },
      include: {
        vendor: { select: { id: true, name: true } },
        building: { select: { id: true, name: true } },
      },
      orderBy: { invoicedAt: "desc" },
      take: 500,
    }),
  ]);

  const rows: ExpenseRow[] = [
    ...expenses.map((e): ExpenseRow => ({
      id: e.id,
      category: e.category,
      description: e.description,
      amount: Number(e.amount),
      expenseDate: e.expenseDate.toISOString(),
      vendorId: e.vendor?.id ?? null,
      vendorName: e.vendor?.name ?? null,
      buildingId: e.building?.id ?? null,
      buildingName: e.building?.name ?? null,
      method: e.method,
      reference: e.reference,
      status: e.status,
      paidAt: e.paidAt?.toISOString() ?? null,
      notes: e.notes,
      derived: false,
    })),
    ...tickets.map((t): ExpenseRow => ({
      id: t.id,
      category: "MAINTENANCE",
      description: `${t.ticketNumber} · ${t.title}`,
      amount: Number(t.invoiceAmount),
      expenseDate: (t.invoicedAt ?? t.updatedAt).toISOString(),
      vendorId: t.vendor?.id ?? null,
      vendorName: t.vendor?.name ?? null,
      buildingId: t.building?.id ?? null,
      buildingName: t.building?.name ?? null,
      method: null,
      reference: t.invoiceNumber,
      status: "PAID",
      paidAt: (t.invoicedAt ?? t.updatedAt).toISOString(),
      notes: null,
      derived: true,
    })),
  ];

  return rows.sort(
    (a, b) =>
      new Date(b.expenseDate).getTime() - new Date(a.expenseDate).getTime(),
  );
}

function monthKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

/** Last N months of cash flow (paid income vs paid expenses). */
export async function getMonthlyFlows(
  companyId: string,
  months = 12,
): Promise<MonthlyFlow[]> {
  const from = new Date();
  from.setMonth(from.getMonth() - (months - 1));
  from.setDate(1);
  from.setHours(0, 0, 0, 0);

  const [rent, sale, invoices, expenses, tickets] = await Promise.all([
    prisma.rentPayment.findMany({
      where: { companyId, status: "PAID", paidAt: { gte: from } },
      select: { paidAt: true, amount: true },
    }),
    prisma.salePayment.findMany({
      where: { companyId, status: "PAID", paidAt: { gte: from } },
      select: { paidAt: true, amount: true },
    }),
    prisma.invoice.findMany({
      where: { companyId, status: "PAID", paidAt: { gte: from } },
      select: { paidAt: true, total: true },
    }),
    prisma.expense.findMany({
      where: { companyId, status: "PAID", paidAt: { gte: from } },
      select: { paidAt: true, amount: true },
    }),
    prisma.maintenanceTicket.findMany({
      where: {
        companyId,
        invoiceAmount: { not: null },
        invoicedAt: { gte: from },
      },
      select: { invoicedAt: true, invoiceAmount: true },
    }),
  ]);

  const flows = new Map<string, { income: number; expenses: number }>();
  for (let i = 0; i < months; i++) {
    const d = new Date(from);
    d.setMonth(d.getMonth() + i);
    flows.set(monthKey(d), { income: 0, expenses: 0 });
  }

  const add = (
    date: Date | null,
    amount: unknown,
    kind: "income" | "expenses",
  ) => {
    if (!date) return;
    const bucket = flows.get(monthKey(date));
    if (bucket) bucket[kind] += Number(amount);
  };

  for (const p of rent) add(p.paidAt, p.amount, "income");
  for (const p of sale) add(p.paidAt, p.amount, "income");
  for (const i of invoices) add(i.paidAt, i.total, "income");
  for (const e of expenses) add(e.paidAt, e.amount, "expenses");
  for (const t of tickets) add(t.invoicedAt, t.invoiceAmount, "expenses");

  return [...flows.entries()].map(([month, { income, expenses }]) => ({
    month,
    income: Math.round(income * 100) / 100,
    expenses: Math.round(expenses * 100) / 100,
    net: Math.round((income - expenses) * 100) / 100,
  }));
}
