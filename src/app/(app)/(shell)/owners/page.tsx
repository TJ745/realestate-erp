import type { Metadata } from "next";
import { UserCog } from "lucide-react";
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
import { formatMoney } from "@/lib/format";
import { SearchInput } from "@/components/search-input";
import { getOwnerRoster } from "@/modules/directory/queries";

export const metadata: Metadata = { title: "Owners" };

export default async function OwnersPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const ctx = await requirePermission("owner:view");
  const currency = ctx.membership.company.currency;
  const { q } = await searchParams;

  const { rows, totals } = await getOwnerRoster(ctx.membership.companyId, q);

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Owners</h1>
        <p className="text-sm text-muted-foreground">
          {rows.length} owner{rows.length === 1 ? "" : "s"} · {totals.units}{" "}
          unit{totals.units === 1 ? "" : "s"} under ownership
          {totals.rentYtd > 0 &&
            ` · ${formatMoney(totals.rentYtd, currency)} rent collected YTD`}
        </p>
      </div>

      <Suspense>
        <SearchInput placeholder="Search owners…" />
      </Suspense>

      {rows.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-md border border-dashed py-16 text-center">
          <UserCog className="size-8 text-muted-foreground" />
          <div>
            <p className="font-medium">No owners found</p>
            <p className="text-sm text-muted-foreground">
              Owners appear here once contacts are set as the owner of a unit
              or building.
            </p>
          </div>
        </div>
      ) : (
        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Owner</TableHead>
                <TableHead className="text-right">Units</TableHead>
                <TableHead className="text-right">Buildings</TableHead>
                <TableHead className="text-right">Occupancy</TableHead>
                <TableHead className="text-right">
                  Rent collected (YTD)
                </TableHead>
                <TableHead className="text-right">Open tickets</TableHead>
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
                  <TableCell className="text-right">{row.unitCount}</TableCell>
                  <TableCell className="text-right">
                    {row.buildingCount || "—"}
                  </TableCell>
                  <TableCell className="text-right">
                    {row.occupancyPct !== null ? `${row.occupancyPct}%` : "—"}
                  </TableCell>
                  <TableCell className="text-right">
                    {row.rentCollectedYtd > 0
                      ? formatMoney(row.rentCollectedYtd, currency)
                      : "—"}
                  </TableCell>
                  <TableCell className="text-right">
                    {row.openTickets || "—"}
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
