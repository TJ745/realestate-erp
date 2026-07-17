import { Building2 } from "lucide-react";
import { redirect } from "next/navigation";

import { requireCompany } from "@/lib/auth/session";
import { ACCENT } from "@/lib/module-colors";
import { SignOutButton } from "@/modules/auth/components/sign-out-button";
import { cn } from "@/lib/utils";

/** Minimal chrome for portal logins — no staff sidebar or command palette. */
export default async function PortalLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const ctx = await requireCompany();
  if (!ctx.membership.contactId && !ctx.membership.vendorId) {
    redirect("/dashboard");
  }

  const isVendor = Boolean(ctx.membership.vendorId);
  const isOwner = ctx.membership.role.name === "Owner (Portal)";
  const accent = ACCENT[isVendor ? "rose" : isOwner ? "purple" : "orange"];

  return (
    <div className="flex min-h-svh flex-col">
      <header className="flex h-14 items-center justify-between border-b px-4 sm:px-6">
        <div className="flex items-center gap-2 font-semibold">
          <div className={cn("flex size-7 items-center justify-center rounded-md", accent.iconBg)}>
            <Building2 className={cn("size-4", accent.icon)} />
          </div>
          {ctx.membership.company.name}
          <span
            className={cn(
              "ml-1 rounded-full border px-2 py-0.5 text-xs font-normal",
              accent.badgeText,
              accent.badgeBorder,
            )}
          >
            {ctx.membership.role.name.replace(" (Portal)", "")} portal
          </span>
        </div>
        <div className="flex items-center gap-3">
          <span className="hidden text-sm text-muted-foreground sm:block">
            {ctx.user.name}
          </span>
          <SignOutButton />
        </div>
      </header>
      <main className="mx-auto w-full max-w-4xl flex-1 p-4 sm:p-6">
        {children}
      </main>
    </div>
  );
}
