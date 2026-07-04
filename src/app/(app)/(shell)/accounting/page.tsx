import type { Metadata } from "next";
import { ArrowDownRight, ArrowUpRight, Scale, Wallet } from "lucide-react";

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
import { requirePermission } from "@/lib/auth/session";
import { cn } from "@/lib/utils";
import { formatMoney } from "@/lib/format";
import { getMonthlyFlows } from "@/modules/accounting/queries";

export const metadata: Metadata = { title: "Accounting" };

function monthLabel(key: string): string {
  const [year, month] = key.split("-").map(Number);
  return new Date(year, month - 1, 1).toLocaleDateString("en", {
    month: "short",
    year: "numeric",
  });
}

export default async function AccountingOverviewPage() {
  const ctx = await requirePermission("accounting:view");
  const currency = ctx.membership.company.currency;

  const flows = await getMonthlyFlows(ctx.membership.companyId, 12);
  const current = flows[flows.length - 1];
  const ytd = flows
    .filter((f) => f.month.startsWith(String(new Date().getFullYear())))
    .reduce(
      (acc, f) => ({
        income: acc.income + f.income,
        expenses: acc.expenses + f.expenses,
      }),
      { income: 0, expenses: 0 },
    );

  const stats = [
    {
      title: "Income (this month)",
      value: formatMoney(current?.income ?? 0, currency),
      icon: ArrowUpRight,
    },
    {
      title: "Expenses (this month)",
      value: formatMoney(current?.expenses ?? 0, currency),
      icon: ArrowDownRight,
    },
    {
      title: "Net (this month)",
      value: formatMoney(current?.net ?? 0, currency),
      icon: Scale,
    },
    {
      title: "Net (year to date)",
      value: formatMoney(ytd.income - ytd.expenses, currency),
      icon: Wallet,
      hint: `${formatMoney(ytd.income, currency)} in · ${formatMoney(ytd.expenses, currency)} out`,
    },
  ];

  const hasAny = flows.some((f) => f.income !== 0 || f.expenses !== 0);

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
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

      <Card>
        <CardHeader>
          <CardTitle className="text-base">
            Cash flow — last 12 months
          </CardTitle>
        </CardHeader>
        <CardContent>
          {!hasAny ? (
            <p className="py-8 text-center text-sm text-muted-foreground">
              No money movement yet. Paid rent, sale payments, invoices, and
              expenses will appear here automatically.
            </p>
          ) : (
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Month</TableHead>
                    <TableHead className="text-right">Income</TableHead>
                    <TableHead className="text-right">Expenses</TableHead>
                    <TableHead className="text-right">Net</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {[...flows].reverse().map((flow) => (
                    <TableRow key={flow.month}>
                      <TableCell className="font-medium">
                        {monthLabel(flow.month)}
                      </TableCell>
                      <TableCell className="text-right">
                        {flow.income > 0
                          ? formatMoney(flow.income, currency)
                          : "—"}
                      </TableCell>
                      <TableCell className="text-right">
                        {flow.expenses > 0
                          ? formatMoney(flow.expenses, currency)
                          : "—"}
                      </TableCell>
                      <TableCell
                        className={cn(
                          "text-right font-medium",
                          flow.net > 0 && "text-emerald-400",
                          flow.net < 0 && "text-red-400",
                        )}
                      >
                        {formatMoney(flow.net, currency)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
