import { redirect } from "next/navigation";

import { requireCompany } from "@/lib/auth/session";
import { hasPermission } from "@/lib/auth/session";
import type { Permission } from "@/lib/permissions/catalog";

const TAB_ORDER: { href: string; permission: Permission }[] = [
  { href: "/settings/general", permission: "company:update" },
  { href: "/settings/branches", permission: "branch:view" },
  { href: "/settings/members", permission: "member:view" },
  { href: "/settings/roles", permission: "role:view" },
  { href: "/settings/automation", permission: "automation:view" },
  { href: "/settings/audit", permission: "audit:view" },
];

export default async function SettingsPage() {
  const ctx = await requireCompany();
  const first = TAB_ORDER.find((tab) => hasPermission(ctx, tab.permission));
  redirect(first?.href ?? "/dashboard");
}
