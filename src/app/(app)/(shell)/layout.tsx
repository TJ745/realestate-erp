import { cookies } from "next/headers";

import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { AppHeader } from "@/components/layout/app-header";
import { AppSidebar } from "@/components/layout/app-sidebar";
import { requireCompany } from "@/lib/auth/session";
import { ALL_PERMISSIONS } from "@/lib/permissions/catalog";
import type { ShellMembership } from "@/components/layout/types";

export default async function ShellLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const ctx = await requireCompany();
  const cookieStore = await cookies();
  const sidebarOpen = cookieStore.get("sidebar_state")?.value !== "false";

  const memberships: ShellMembership[] = ctx.memberships.map((m) => ({
    companyId: m.companyId,
    companyName: m.company.name,
    roleName: m.role.name,
    branchName: m.branch?.name ?? null,
  }));

  const permissions = ctx.user.isSuperAdmin
    ? [...ALL_PERMISSIONS]
    : [...ctx.permissions];

  return (
    <SidebarProvider defaultOpen={sidebarOpen}>
      <AppSidebar
        user={{
          name: ctx.user.name,
          email: ctx.user.email,
          image: ctx.user.image ?? null,
        }}
        memberships={memberships}
        activeCompanyId={ctx.membership.companyId}
        permissions={permissions}
      />
      <SidebarInset>
        <AppHeader permissions={permissions} userId={ctx.user.id} />
        <div className="flex flex-1 flex-col p-6">{children}</div>
      </SidebarInset>
    </SidebarProvider>
  );
}
