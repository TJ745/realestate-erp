import type { Metadata } from "next";
import { Users } from "lucide-react";
import { Suspense } from "react";

import { EmptyState } from "@/components/ui/empty-state";
import {
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { requirePermission } from "@/lib/auth/session";
import { formatMoney } from "@/lib/format";
import { PayrollMonthPicker } from "@/modules/hr/components/payroll-month-picker";
import { getPayrollPrep } from "@/modules/hr/queries";

export const metadata: Metadata = { title: "Payroll prep" };

export default async function PayrollPage({
  searchParams,
}: {
  searchParams: Promise<{ month?: string }>;
}) {
  const ctx = await requirePermission("hr:view");
  const currency = ctx.membership.company.currency;
  const { month: rawMonth } = await searchParams;

  const now = new Date();
  const fallback = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  const monthKey = /^\d{4}-\d{2}$/.test(rawMonth ?? "")
    ? (rawMonth as string)
    : fallback;
  const [year, month] = monthKey.split("-").map(Number);

  const rows = await getPayrollPrep(ctx.membership.companyId, year, month);
  const totals = rows.reduce(
    (acc, row) => ({
      gross: acc.gross + row.basicSalary + row.allowances,
      deductions: acc.deductions + row.deduction,
      net: acc.net + row.net,
    }),
    { gross: 0, deductions: 0, net: 0 },
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-muted-foreground">
          Preparation only — gross salary plus allowances, minus approved
          unpaid-leave days (basic/30 per day). Export lands with Reports.
        </p>
        <Suspense>
          <PayrollMonthPicker month={monthKey} />
        </Suspense>
      </div>

      {rows.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No active employees"
          description="Add them on the Employees tab."
        />
      ) : (
        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Employee</TableHead>
                <TableHead>Department</TableHead>
                <TableHead className="text-right">Basic</TableHead>
                <TableHead className="text-right">Allowances</TableHead>
                <TableHead className="text-right">Unpaid days</TableHead>
                <TableHead className="text-right">Deduction</TableHead>
                <TableHead className="text-right">Net</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((row) => (
                <TableRow key={row.employeeId}>
                  <TableCell>
                    <span className="font-medium">{row.name}</span>
                    <p className="font-mono text-xs text-muted-foreground">
                      {row.employeeNumber}
                    </p>
                  </TableCell>
                  <TableCell>{row.departmentName ?? "—"}</TableCell>
                  <TableCell className="text-right">
                    {row.basicSalary > 0
                      ? formatMoney(row.basicSalary, currency)
                      : "—"}
                  </TableCell>
                  <TableCell className="text-right">
                    {row.allowances > 0
                      ? formatMoney(row.allowances, currency)
                      : "—"}
                  </TableCell>
                  <TableCell className="text-right">
                    {row.unpaidLeaveDays || "—"}
                  </TableCell>
                  <TableCell className="text-right text-red-400">
                    {row.deduction > 0
                      ? `−${formatMoney(row.deduction, currency)}`
                      : "—"}
                  </TableCell>
                  <TableCell className="text-right font-medium">
                    {formatMoney(row.net, currency)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
            <TableFooter>
              <TableRow>
                <TableCell colSpan={2} className="font-medium">
                  Total ({rows.length} employees)
                </TableCell>
                <TableCell colSpan={3} className="text-right text-muted-foreground">
                  Gross {formatMoney(totals.gross, currency)}
                </TableCell>
                <TableCell className="text-right text-red-400">
                  −{formatMoney(totals.deductions, currency)}
                </TableCell>
                <TableCell className="text-right font-semibold">
                  {formatMoney(totals.net, currency)}
                </TableCell>
              </TableRow>
            </TableFooter>
          </Table>
        </div>
      )}
    </div>
  );
}
