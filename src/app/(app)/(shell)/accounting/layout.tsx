import { requirePermission } from "@/lib/auth/session";
import { AccountingNav } from "@/modules/accounting/components/accounting-nav";

export default async function AccountingLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  await requirePermission("accounting:view");

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Accounting</h1>
        <p className="text-sm text-muted-foreground">
          Cash-basis ledger — income and expenses from rent, sales, invoices,
          and operations.
        </p>
      </div>
      <AccountingNav />
      <div>{children}</div>
    </div>
  );
}
