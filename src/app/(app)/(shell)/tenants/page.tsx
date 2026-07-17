import type { Metadata } from "next";
import { KeyRound } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";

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
import { cn } from "@/lib/utils";
import { formatDate, formatMoney } from "@/lib/format";
import { SearchInput } from "@/components/search-input";
import { getTenantRoster } from "@/modules/directory/queries";

export const metadata: Metadata = { title: "Tenants" };

export default async function TenantsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const ctx = await requirePermission("tenant:view");
  const currency = ctx.membership.company.currency;
  const { q } = await searchParams;

  const { rows, totals } = await getTenantRoster(ctx.membership.companyId, q);
  const withActiveLease = rows.filter((r) => r.activeLeases.length > 0).length;

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Tenants</h1>
        <p className="text-sm text-muted-foreground">
          {rows.length} tenant{rows.length === 1 ? "" : "s"} ·{" "}
          {withActiveLease} with an active lease
          {totals.overdue > 0 &&
            ` · ${formatMoney(totals.overdue, currency)} overdue`}
        </p>
      </div>

      <Suspense>
        <SearchInput placeholder="Search tenants…" />
      </Suspense>

      {rows.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-md border border-dashed py-16 text-center">
          <KeyRound className="size-8 text-muted-foreground" />
          <div>
            <p className="font-medium">No tenants found</p>
            <p className="text-sm text-muted-foreground">
              Tenants appear here once contacts are tagged as tenants or added
              to a lease.
            </p>
          </div>
        </div>
      ) : (
        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Tenant</TableHead>
                <TableHead>Lease</TableHead>
                <TableHead className="text-right">Outstanding</TableHead>
                <TableHead className="text-right">Overdue</TableHead>
                <TableHead className="text-right">Open requests</TableHead>
                <TableHead>Portal</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((row) => (
                <TableRow key={row.contactId}>
                  <TableCell>
                    <Link
                      href={`/contacts/${row.contactId}`}
                      className="font-medium hover:underline"
                    >
                      {row.name}
                    </Link>
                    <p className="text-xs text-muted-foreground">
                      {[row.email, row.phone].filter(Boolean).join(" · ") ||
                        "—"}
                    </p>
                  </TableCell>
                  <TableCell>
                    {row.activeLeases.length === 0 ? (
                      <span className="text-muted-foreground">No lease</span>
                    ) : (
                      <div className="grid gap-0.5 text-sm leading-tight">
                        {row.activeLeases.map((lease) => (
                          <Link
                            key={lease.leaseId}
                            href={`/leases/${lease.leaseId}`}
                            className="hover:underline"
                          >
                            {lease.unitLabel}
                            <span className="text-xs text-muted-foreground">
                              {" "}
                              · ends {formatDate(lease.endDate)}
                            </span>
                          </Link>
                        ))}
                      </div>
                    )}
                  </TableCell>
                  <TableCell className="text-right">
                    {row.outstanding > 0
                      ? formatMoney(row.outstanding, currency)
                      : "—"}
                  </TableCell>
                  <TableCell
                    className={cn(
                      "text-right",
                      row.overdueAmount > 0 && "font-medium text-red-400",
                    )}
                  >
                    {row.overdueAmount > 0
                      ? `${formatMoney(row.overdueAmount, currency)} (${row.overdueCount})`
                      : "—"}
                  </TableCell>
                  <TableCell className="text-right">
                    {row.openRequests || "—"}
                  </TableCell>
                  <TableCell>
                    {row.hasPortal ? (
                      <Badge
                        variant="outline"
                        className="border-emerald-400/40 text-emerald-400"
                      >
                        Active
                      </Badge>
                    ) : (
                      <span className="text-sm text-muted-foreground">—</span>
                    )}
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
