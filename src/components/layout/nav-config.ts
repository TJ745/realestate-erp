import {
  BarChart3,
  Building,
  CalendarDays,
  Calculator,
  Contact,
  FileText,
  FolderOpen,
  Handshake,
  IdCard,
  KeyRound,
  LayoutDashboard,
  Settings,
  Target,
  Truck,
  UserCog,
  Wrench,
  type LucideIcon,
} from "lucide-react";

import type { Permission } from "@/lib/permissions/catalog";
import type { ColorKey } from "@/lib/module-colors";

export type NavItem = {
  title: string;
  href: string;
  icon: LucideIcon;
  /** Hidden unless the user holds this permission. */
  permission?: Permission;
  /** Hidden unless the user holds at least one of these permissions. */
  anyPermission?: Permission[];
  /** Module not built yet — rendered disabled with a "Soon" badge. */
  soon?: boolean;
  /** Accent color for the active/hover state — see src/lib/module-colors.ts. */
  color: ColorKey;
};

export type NavSection = {
  label: string;
  items: NavItem[];
};

/** Every permission gating a tab inside Settings — used by the sidebar's single "Settings" entry. */
export const SETTINGS_PERMISSIONS: Permission[] = [
  "company:update",
  "branch:view",
  "member:view",
  "role:view",
  "automation:view",
  "audit:view",
];

export const NAV_SECTIONS: NavSection[] = [
  {
    label: "Overview",
    items: [
      {
        title: "Dashboard",
        href: "/dashboard",
        icon: LayoutDashboard,
        permission: "dashboard:view",
        color: "blue",
      },
      {
        title: "Reports",
        href: "/reports",
        icon: BarChart3,
        permission: "report:view",
        color: "indigo",
      },
      {
        title: "Calendar",
        href: "/calendar",
        icon: CalendarDays,
        permission: "calendar:view",
        color: "slate",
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
        color: "cyan",
      },
      {
        title: "Leads",
        href: "/leads",
        icon: Target,
        permission: "lead:view",
        color: "cyan",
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
        color: "emerald",
      },
      {
        title: "Sales",
        href: "/sales",
        icon: Handshake,
        permission: "sale:view",
        color: "amber",
      },
      {
        title: "Leases",
        href: "/leases",
        icon: FileText,
        permission: "lease:view",
        color: "violet",
      },
      {
        title: "Tenants",
        href: "/tenants",
        icon: KeyRound,
        permission: "tenant:view",
        color: "orange",
      },
      {
        title: "Owners",
        href: "/owners",
        icon: UserCog,
        permission: "owner:view",
        color: "purple",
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
        color: "red",
      },
      {
        title: "Vendors",
        href: "/vendors",
        icon: Truck,
        permission: "vendor:view",
        color: "rose",
      },
      {
        title: "Accounting",
        href: "/accounting",
        icon: Calculator,
        permission: "accounting:view",
        color: "green",
      },
      {
        title: "HR",
        href: "/hr",
        icon: IdCard,
        permission: "hr:view",
        color: "teal",
      },
      {
        title: "Documents",
        href: "/documents",
        icon: FolderOpen,
        permission: "document:view",
        color: "slate",
      },
    ],
  },
  {
    label: "Administration",
    items: [
      {
        title: "Settings",
        href: "/settings",
        icon: Settings,
        anyPermission: SETTINGS_PERMISSIONS,
        color: "slate",
      },
    ],
  },
];

/** Sections with only the items the given permissions allow. */
export function filterNavSections(permissions: readonly string[]): NavSection[] {
  const held = new Set(permissions);
  const visible = (item: NavItem) => {
    if (item.permission && held.has(item.permission)) return true;
    if (item.anyPermission && item.anyPermission.some((p) => held.has(p))) {
      return true;
    }
    return !item.permission && !item.anyPermission;
  };
  return NAV_SECTIONS.map((section) => ({
    ...section,
    items: section.items.filter(visible),
  })).filter((section) => section.items.length > 0);
}
