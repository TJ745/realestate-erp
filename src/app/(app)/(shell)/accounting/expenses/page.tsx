import type { Metadata } from "next";
import { Plus, ReceiptText } from "lucide-react";

import { Button } from "@/components/ui/button";
import { hasPermission, requirePermission } from "@/lib/auth/session";
import { prisma } from "@/lib/db";
import { ExpenseDialog } from "@/modules/accounting/components/expense-dialog";
import { ExpensesTable } from "@/modules/accounting/components/expenses-table";
import { getExpenseRows } from "@/modules/accounting/queries";

export const metadata: Metadata = { title: "Expenses" };

export default async function ExpensesPage() {
  const ctx = await requirePermission("accounting:view");
  const companyId = ctx.membership.companyId;

  const [rows, vendors, buildings] = await Promise.all([
    getExpenseRows(companyId),
    prisma.vendor.findMany({
      where: { companyId, status: "ACTIVE" },
      select: { id: true, name: true },
      orderBy: { name: "asc" },
    }),
    prisma.building.findMany({
      where: { companyId },
      select: { id: true, name: true },
      orderBy: { name: "asc" },
    }),
  ]);

  const pendingCount = rows.filter((r) => r.status === "PENDING").length;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          {rows.length} expense{rows.length === 1 ? "" : "s"}
          {pendingCount > 0 && ` · ${pendingCount} awaiting approval`} —
          maintenance invoices appear automatically.
        </p>
        {hasPermission(ctx, "accounting:create") && (
          <ExpenseDialog
            vendors={vendors}
            buildings={buildings}
            trigger={
              <Button size="sm">
                <Plus className="size-4" />
                New expense
              </Button>
            }
          />
        )}
      </div>

      {rows.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-md border border-dashed py-16 text-center">
          <ReceiptText className="size-8 text-muted-foreground" />
          <div>
            <p className="font-medium">No expenses yet</p>
            <p className="text-sm text-muted-foreground">
              Log utilities, salaries, marketing, and vendor payments.
            </p>
          </div>
        </div>
      ) : (
        <ExpensesTable
          expenses={rows}
          vendors={vendors}
          buildings={buildings}
          currency={ctx.membership.company.currency}
          canUpdate={hasPermission(ctx, "accounting:update")}
          canApprove={hasPermission(ctx, "accounting:approve")}
          canDelete={hasPermission(ctx, "accounting:delete")}
        />
      )}
    </div>
  );
}
