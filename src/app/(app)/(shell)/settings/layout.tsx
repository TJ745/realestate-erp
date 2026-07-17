import { Settings } from "lucide-react";

import { SettingsNav } from "@/modules/settings/components/settings-nav";
import { requireCompany } from "@/lib/auth/session";
import { ALL_PERMISSIONS } from "@/lib/permissions/catalog";

export default async function SettingsLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const ctx = await requireCompany();
  const permissions = ctx.user.isSuperAdmin
    ? [...ALL_PERMISSIONS]
    : [...ctx.permissions];

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <div className="flex size-10 items-center justify-center rounded-lg bg-slate-500/10">
          <Settings className="size-5 text-slate-400" />
        </div>
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Settings</h1>
          <p className="text-sm text-muted-foreground">
            Manage your company, branches, team, and access control.
          </p>
        </div>
      </div>
      <SettingsNav permissions={permissions} />
      <div>{children}</div>
    </div>
  );
}
