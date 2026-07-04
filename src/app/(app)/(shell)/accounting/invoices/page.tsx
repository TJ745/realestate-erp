import type { Metadata } from "next";
import { FileSpreadsheet, Plus } from "lucide-react";

import { Button } from "@/components/ui/button";
import { hasPermission, requirePermission } from "@/lib/auth/session";
import { prisma } from "@/lib/db";
import { InvoiceDialog } from "@/modules/accounting/components/invoice-dialog";
import { InvoicesTable } from "@/modules/accounting/components/invoices-table";
import type { LineItem } from "@/modules/accounting/schemas";
import type { InvoiceRow } from "@/modules/accounting/types";

export const metadata: Metadata = { title: "Invoices" };

export default async function InvoicesPage() {
  const ctx = await requirePermission("accounting:view");
  const companyId = ctx.membership.companyId;
  const currency = ctx.membership.company.currency;
  const now = new Date();

  const [invoices, contacts] = await Promise.all([
    prisma.invoice.findMany({
      where: { companyId },
      include: {
        contact: { select: { id: true, firstName: true, lastName: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 200,
    }),
    prisma.contact.findMany({
      where: { companyId, status: "ACTIVE" },
      select: { id: true, firstName: true, lastName: true },
      orderBy: [{ firstName: "asc" }],
      take: 500,
    }),
  ]);

  const rows: InvoiceRow[] = invoices.map((invoice) => ({
    id: invoice.id,
    invoiceNumber: invoice.invoiceNumber,
    contactId: invoice.contact.id,
    contactName: `${invoice.contact.firstName} ${invoice.contact.lastName}`,
    title: invoice.title,
    lineItems: invoice.lineItems as LineItem[],
    subtotal: Number(invoice.subtotal),
    taxRate: invoice.taxRate ? Number(invoice.taxRate) : null,
    total: Number(invoice.total),
    issueDate: invoice.issueDate.toISOString(),
    dueDate: invoice.dueDate.toISOString(),
    status: invoice.status,
    paidAt: invoice.paidAt?.toISOString() ?? null,
    notes: invoice.notes,
    isOverdue: invoice.status === "SENT" && invoice.dueDate < now,
  }));

  const contactOptions = contacts.map((c) => ({
    id: c.id,
    name: `${c.firstName} ${c.lastName}`,
  }));

  const outstanding = rows.filter((r) => r.status === "SENT").length;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          {rows.length} invoice{rows.length === 1 ? "" : "s"}
          {outstanding > 0 && ` · ${outstanding} outstanding`} — PDF export
          arrives with the Documents module.
        </p>
        {hasPermission(ctx, "accounting:create") && (
          <InvoiceDialog
            contacts={contactOptions}
            currency={currency}
            trigger={
              <Button size="sm">
                <Plus className="size-4" />
                New invoice
              </Button>
            }
          />
        )}
      </div>

      {rows.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-md border border-dashed py-16 text-center">
          <FileSpreadsheet className="size-8 text-muted-foreground" />
          <div>
            <p className="font-medium">No invoices yet</p>
            <p className="text-sm text-muted-foreground">
              Bill owners, tenants, or corporate clients for services.
            </p>
          </div>
        </div>
      ) : (
        <InvoicesTable
          invoices={rows}
          contacts={contactOptions}
          currency={currency}
          canUpdate={hasPermission(ctx, "accounting:update")}
          canDelete={hasPermission(ctx, "accounting:delete")}
        />
      )}
    </div>
  );
}
