import type { Metadata } from "next";

import { hasPermission, requirePermission } from "@/lib/auth/session";
import { prisma } from "@/lib/db";
import { DashboardGrid } from "@/modules/dashboard/components/dashboard-grid";
import { QuickActions } from "@/modules/dashboard/components/quick-actions";
import { RecentActivity } from "@/modules/dashboard/components/recent-activity";
import { WelcomeBanner } from "@/modules/dashboard/components/welcome-banner";
import { getDashboardData, getRecentActivity } from "@/modules/dashboard/queries";
import type { ContactOption, MemberOption } from "@/modules/crm/types";

export const metadata: Metadata = { title: "Dashboard" };

export default async function DashboardPage() {
  const ctx = await requirePermission("dashboard:view");
  const currency = ctx.membership.company.currency;
  const companyId = ctx.membership.companyId;

  const canCreateContact = hasPermission(ctx, "contact:create");
  const canCreateLead = hasPermission(ctx, "lead:create");

  const [data, recentActivity, membershipRows, branchRows, contactRows] =
    await Promise.all([
      getDashboardData(companyId, currency),
      getRecentActivity(companyId),
      canCreateContact || canCreateLead
        ? prisma.membership.findMany({
            where: { companyId, status: "ACTIVE" },
            select: { user: { select: { id: true, name: true, image: true } } },
          })
        : Promise.resolve([]),
      canCreateContact
        ? prisma.branch.findMany({
            where: { companyId, status: "ACTIVE" },
            select: { id: true, name: true },
          })
        : Promise.resolve([]),
      canCreateLead
        ? prisma.contact.findMany({
            where: { companyId, status: "ACTIVE" },
            select: { id: true, firstName: true, lastName: true },
            orderBy: { firstName: "asc" },
            take: 500,
          })
        : Promise.resolve([]),
    ]);

  const members: MemberOption[] = membershipRows.map((m) => m.user);
  const contacts: ContactOption[] = contactRows.map((c) => ({
    id: c.id,
    name: `${c.firstName} ${c.lastName}`,
  }));

  return (
    <div className="space-y-6">
      <WelcomeBanner
        name={ctx.user.name}
        companyName={ctx.membership.company.name}
      />
      <QuickActions
        members={members}
        branches={branchRows}
        contacts={contacts}
        canCreateContact={canCreateContact}
        canCreateLead={canCreateLead}
        canCreateTicket={hasPermission(ctx, "maintenance:create")}
        canCreateInvoice={hasPermission(ctx, "accounting:create")}
      />
      <DashboardGrid
        data={data}
        currency={currency}
        canCustomize={hasPermission(ctx, "dashboard:customize")}
      />
      <RecentActivity items={recentActivity} />
    </div>
  );
}
