import type { Metadata } from "next";
import { Banknote } from "lucide-react";
import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { requirePermission } from "@/lib/auth/session";
import { formatDate, formatMoney } from "@/lib/format";
import { getIncomeRows } from "@/modules/accounting/queries";

export const metadata: Metadata = { title: "Income" };

const SOURCE_STYLES: Record<string, string> = {
  RENT: "border-sky-400/40 text-sky-400",
  SALE: "border-emerald-400/40 text-emerald-400",
  INVOICE: "border-violet-400/40 text-violet-400",
};

export default async function IncomePage() {
  const ctx = await requirePermission("accounting:view");
  const currency = ctx.membership.company.currency;

  const rows = await getIncomeRows(ctx.membership.companyId);
  const total = rows.reduce((sum, row) => sum + row.amount, 0);

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">
        {rows.length} receipt{rows.length === 1 ? "" : "s"} ·{" "}
        {formatMoney(total, currency)} collected — derived live from paid rent
        installments, sale payments, and invoices.
      </p>

      {rows.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-md border border-dashed py-16 text-center">
          <Banknote className="size-8 text-muted-foreground" />
          <div>
            <p className="font-medium">No income recorded yet</p>
            <p className="text-sm text-muted-foreground">
              Mark rent installments, sale payments, or invoices as paid and
              they&apos;ll show up here.
            </p>
          </div>
        </div>
      ) : (
        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date</TableHead>
                <TableHead>Source</TableHead>
                <TableHead>Description</TableHead>
                <TableHead>From</TableHead>
                <TableHead>Reference</TableHead>
                <TableHead className="text-right">Amount</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((row) => (
                <TableRow key={row.id}>
                  <TableCell className="whitespace-nowrap text-muted-foreground">
                    {formatDate(row.paidAt)}
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant="outline"
                      className={SOURCE_STYLES[row.source]}
                    >
                      {row.source.charAt(0) +
                        row.source.slice(1).toLowerCase()}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Link href={row.href} className="hover:underline">
                      {row.description}
                    </Link>
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {row.counterparty}
                  </TableCell>
                  <TableCell className="font-mono text-xs text-muted-foreground">
                    {row.reference ?? "—"}
                  </TableCell>
                  <TableCell className="text-right font-medium">
                    {formatMoney(row.amount, currency)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}
