import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { AppHeader } from "@/components/layout/app-header";
import { AppSidebar } from "@/components/layout/app-sidebar";
import { hasPermission, requireCompany } from "@/lib/auth/session";
import { env } from "@/lib/env";
import { ALL_PERMISSIONS } from "@/lib/permissions/catalog";
import { FloatingAssistant } from "@/modules/assistant/components/floating-assistant";
import type { ShellMembership } from "@/components/layout/types";

export default async function ShellLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const ctx = await requireCompany();
  // Portal logins (owner/tenant/vendor) get their own scoped experience.
  if (ctx.membership.contactId || ctx.membership.vendorId) {
    redirect("/portal");
  }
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

  const shellUser = {
    name: ctx.user.name,
    email: ctx.user.email,
    image: ctx.user.image ?? null,
  };

  return (
    <SidebarProvider defaultOpen={sidebarOpen}>
      <AppSidebar
        memberships={memberships}
        activeCompanyId={ctx.membership.companyId}
        permissions={permissions}
      />
      <SidebarInset>
        <AppHeader
          permissions={permissions}
          userId={ctx.user.id}
          user={shellUser}
        />
        <div className="flex flex-1 flex-col p-6">{children}</div>
      </SidebarInset>
      {hasPermission(ctx, "ai_assistant:use") && env.OPENAI_API_KEY && (
        <FloatingAssistant userName={ctx.user.name} />
      )}
    </SidebarProvider>
  );
}
