"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { cn } from "@/lib/utils";
import type { Permission } from "@/lib/permissions/catalog";

const TABS: { title: string; href: string; permission: Permission }[] = [
  { title: "General", href: "/settings/general", permission: "company:update" },
  { title: "Branches", href: "/settings/branches", permission: "branch:view" },
  { title: "Members", href: "/settings/members", permission: "member:view" },
  { title: "Roles", href: "/settings/roles", permission: "role:view" },
  {
    title: "Automation",
    href: "/settings/automation",
    permission: "automation:view",
  },
  { title: "Audit log", href: "/settings/audit", permission: "audit:view" },
];

export function settingsTabsFor(permissions: readonly string[]) {
  const held = new Set(permissions);
  return TABS.filter((tab) => held.has(tab.permission));
}

export function SettingsNav({ permissions }: { permissions: string[] }) {
  const pathname = usePathname();
  const tabs = settingsTabsFor(permissions);

  return (
    <nav className="flex gap-1 border-b">
      {tabs.map((tab) => {
        const active = pathname.startsWith(tab.href);
        return (
          <Link
            key={tab.href}
            href={tab.href}
            className={cn(
              "-mb-px border-b-2 px-3 py-2 text-sm font-medium transition-colors",
              active
                ? "border-primary text-foreground"
                : "border-transparent text-muted-foreground hover:text-foreground",
            )}
          >
            {tab.title}
          </Link>
        );
      })}
    </nav>
  );
}
