import {
  BarChart3,
  Building,
  Building2,
  CalendarDays,
  Calculator,
  Contact,
  FileText,
  FolderOpen,
  Handshake,
  IdCard,
  KeyRound,
  LayoutDashboard,
  ScrollText,
  Settings,
  ShieldCheck,
  Target,
  Truck,
  UserCog,
  Users,
  Wrench,
  Zap,
  type LucideIcon,
} from "lucide-react";

import type { Permission } from "@/lib/permissions/catalog";

export type NavItem = {
  title: string;
  href: string;
  icon: LucideIcon;
  /** Hidden unless the user holds this permission. */
  permission?: Permission;
  /** Module not built yet — rendered disabled with a "Soon" badge. */
  soon?: boolean;
};

export type NavSection = {
  label: string;
  items: NavItem[];
};

export const NAV_SECTIONS: NavSection[] = [
  {
    label: "Overview",
    items: [
      {
        title: "Dashboard",
        href: "/dashboard",
        icon: LayoutDashboard,
        permission: "dashboard:view",
      },
      {
        title: "Reports",
        href: "/reports",
        icon: BarChart3,
        permission: "report:view",
      },
      {
        title: "Calendar",
        href: "/calendar",
        icon: CalendarDays,
        permission: "calendar:view",
      },
    ],
  },
  {
    label: "CRM",
    items: [
      {
        title: "Contacts",
        href: "/contacts",
        icon: Contact,
        permission: "contact:view",
      },
      {
        title: "Leads",
        href: "/leads",
        icon: Target,
        permission: "lead:view",
      },
    ],
  },
  {
    label: "Portfolio",
    items: [
      {
        title: "Properties",
        href: "/properties",
        icon: Building,
        permission: "property:view",
      },
      {
        title: "Sales",
        href: "/sales",
        icon: Handshake,
        permission: "sale:view",
      },
      {
        title: "Leases",
        href: "/leases",
        icon: FileText,
        permission: "lease:view",
      },
      {
        title: "Tenants",
        href: "/tenants",
        icon: KeyRound,
        permission: "tenant:view",
        soon: true,
      },
      {
        title: "Owners",
        href: "/owners",
        icon: UserCog,
        permission: "owner:view",
        soon: true,
      },
    ],
  },
  {
    label: "Operations",
    items: [
      {
        title: "Maintenance",
        href: "/maintenance",
        icon: Wrench,
        permission: "maintenance:view",
      },
      {
        title: "Vendors",
        href: "/vendors",
        icon: Truck,
        permission: "vendor:view",
      },
      {
        title: "Accounting",
        href: "/accounting",
        icon: Calculator,
        permission: "accounting:view",
      },
      {
        title: "HR",
        href: "/hr",
        icon: IdCard,
        permission: "hr:view",
      },
      {
        title: "Documents",
        href: "/documents",
        icon: FolderOpen,
        permission: "document:view",
      },
    ],
  },
  {
    label: "Administration",
    items: [
      {
        title: "Automation",
        href: "/automation",
        icon: Zap,
        permission: "automation:view",
      },
      {
        title: "Company",
        href: "/settings/general",
        icon: Settings,
        permission: "company:update",
      },
      {
        title: "Branches",
        href: "/settings/branches",
        icon: Building2,
        permission: "branch:view",
      },
      {
        title: "Members",
        href: "/settings/members",
        icon: Users,
        permission: "member:view",
      },
      {
        title: "Roles & permissions",
        href: "/settings/roles",
        icon: ShieldCheck,
        permission: "role:view",
      },
      {
        title: "Audit log",
        href: "/settings/audit",
        icon: ScrollText,
        permission: "audit:view",
      },
    ],
  },
];

/** Sections with only the items the given permissions allow. */
export function filterNavSections(permissions: readonly string[]): NavSection[] {
  const held = new Set(permissions);
  return NAV_SECTIONS.map((section) => ({
    ...section,
    items: section.items.filter(
      (item) => !item.permission || held.has(item.permission),
    ),
  })).filter((section) => section.items.length > 0);
}
