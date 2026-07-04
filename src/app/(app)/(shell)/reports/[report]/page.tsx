import type { Metadata } from "next";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { hasPermission, requirePermission } from "@/lib/auth/session";
import { cn } from "@/lib/utils";
import { formatMoney } from "@/lib/format";
import { ReportToolbar } from "@/modules/reports/components/report-toolbar";
import {
  getReportData,
  isReportId,
  REPORTS,
  type ReportColumn,
} from "@/modules/reports/queries";

export const metadata: Metadata = { title: "Report" };

function parseDate(value: string | undefined): Date | undefined {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return undefined;
  const date = new Date(`${value}T00:00:00.000Z`);
  return Number.isNaN(date.getTime()) ? undefined : date;
}

function formatCell(
  column: ReportColumn,
  value: string | number | null,
  currency: string,
): string {
  if (value === null || value === "") return "—";
  switch (column.kind) {
    case "money":
      return formatMoney(Number(value), currency);
    case "percent":
      return `${value}%`;
    default:
      return String(value);
  }
}

export default async function ReportPage({
  params,
  searchParams,
}: {
  params: Promise<{ report: string }>;
  searchParams: Promise<{ from?: string; to?: string }>;
}) {
  const { report } = await params;
  if (!isReportId(report)) notFound();
  const ctx = await requirePermission("report:view");
  const { from, to } = await searchParams;

  const meta = REPORTS[report];
  const currency = ctx.membership.company.currency;
  const data = await getReportData(report, ctx.membership.companyId, currency, {
    from: parseDate(from),
    to: parseDate(to),
  });

  return (
    <div className="space-y-4">
      <div className="print:hidden">
        <Link
          href="/reports"
          className="mb-1 flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-3.5" />
          Reports
        </Link>
        <h1 className="text-2xl font-semibold tracking-tight">{meta.title}</h1>
        <p className="text-sm text-muted-foreground">{meta.description}</p>
      </div>
      {/* Print header */}
      <div className="hidden print:block">
        <h1 className="text-xl font-semibold">{meta.title}</h1>
        <p className="text-sm">
          {ctx.membership.company.name} · generated{" "}
          {new Date().toLocaleDateString("en")}
          {from && ` · from ${from}`}
          {to && ` · to ${to}`}
        </p>
      </div>

      <Suspense>
        <ReportToolbar
          report={report}
          ranged={meta.ranged}
          canExport={hasPermission(ctx, "report:export")}
        />
      </Suspense>

      {data.summary.length > 0 && (
        <div className="flex flex-wrap gap-x-6 gap-y-1 rounded-md border bg-card/50 px-4 py-3 text-sm print:border-0 print:px-0">
          {data.summary.map((line) => (
            <span key={line} className="font-medium">
              {line}
            </span>
          ))}
        </div>
      )}

      {data.rows.length === 0 ? (
        <div className="rounded-md border border-dashed py-16 text-center text-sm text-muted-foreground">
          No data for this period.
        </div>
      ) : (
        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                {data.columns.map((column) => (
                  <TableHead
                    key={column.key}
                    className={cn(
                      (column.kind === "money" ||
                        column.kind === "number" ||
                        column.kind === "percent") &&
                        "text-right",
                    )}
                  >
                    {column.label}
                  </TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.rows.map((row, index) => (
                <TableRow key={index}>
                  {data.columns.map((column) => (
                    <TableCell
                      key={column.key}
                      className={cn(
                        (column.kind === "money" ||
                          column.kind === "number" ||
                          column.kind === "percent") &&
                          "text-right",
                        column.kind === "date" &&
                          "whitespace-nowrap text-muted-foreground",
                      )}
                    >
                      {formatCell(column, row[column.key] ?? null, currency)}
                    </TableCell>
                  ))}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}
