import { ShieldCheck } from "lucide-react";
import Link from "next/link";

import { requireSuperAdmin } from "@/lib/auth/session";
import { ACCENT } from "@/lib/module-colors";
import { SignOutButton } from "@/modules/auth/components/sign-out-button";
import { cn } from "@/lib/utils";

const NAV = [
  { href: "/admin", label: "Overview" },
  { href: "/admin/requests", label: "Requests" },
  { href: "/admin/companies", label: "Companies" },
];

/** Minimal chrome for the platform-operator console — not company-scoped. */
export default async function AdminLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const ctx = await requireSuperAdmin();
  const accent = ACCENT.slate;

  return (
    <div className="flex min-h-svh flex-col">
      <header className="flex h-14 items-center justify-between border-b px-4 sm:px-6">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2 font-semibold">
            <div className={cn("flex size-7 items-center justify-center rounded-md", accent.iconBg)}>
              <ShieldCheck className={cn("size-4", accent.icon)} />
            </div>
            Platform admin
          </div>
          <nav className="hidden items-center gap-1 sm:flex">
            {NAV.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="rounded-md px-3 py-1.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              >
                {item.label}
              </Link>
            ))}
          </nav>
        </div>
        <div className="flex items-center gap-3">
          <span className="hidden text-sm text-muted-foreground sm:block">
            {ctx.user.name}
          </span>
          <Link
            href="/dashboard"
            className="text-sm text-muted-foreground underline-offset-4 hover:underline"
          >
            Back to app
          </Link>
          <SignOutButton />
        </div>
      </header>
      <nav className="flex items-center gap-1 border-b px-4 py-2 sm:hidden">
        {NAV.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className="rounded-md px-3 py-1.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            {item.label}
          </Link>
        ))}
      </nav>
      <main className="mx-auto w-full max-w-6xl flex-1 p-4 sm:p-6">
        {children}
      </main>
    </div>
  );
}
