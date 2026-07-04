import type { Metadata } from "next";

import { hasPermission, requirePermission } from "@/lib/auth/session";
import { DashboardGrid } from "@/modules/dashboard/components/dashboard-grid";
import { getDashboardData } from "@/modules/dashboard/queries";

export const metadata: Metadata = { title: "Dashboard" };

export default async function DashboardPage() {
  const ctx = await requirePermission("dashboard:view");
  const currency = ctx.membership.company.currency;

  const data = await getDashboardData(ctx.membership.companyId, currency);

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">
          Welcome back, {ctx.user.name.split(" ")[0]}
        </h1>
        <p className="text-sm text-muted-foreground">
          {ctx.membership.company.name} — here&apos;s where things stand.
        </p>
      </div>
      <DashboardGrid
        data={data}
        currency={currency}
        canCustomize={hasPermission(ctx, "dashboard:customize")}
      />
    </div>
  );
}
