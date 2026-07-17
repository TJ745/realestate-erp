"use client";

import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

/** Static path segment → display label. */
const LABELS: Record<string, string> = {
  dashboard: "Dashboard",
  reports: "Reports",
  calendar: "Calendar",
  contacts: "Contacts",
  leads: "Leads",
  properties: "Properties",
  sales: "Sales",
  leases: "Leases",
  tenants: "Tenants",
  owners: "Owners",
  maintenance: "Maintenance",
  vendors: "Vendors",
  accounting: "Accounting",
  hr: "HR",
  documents: "Documents",
  notifications: "Notifications",
  profile: "Profile",
  portal: "Portal",
  settings: "Settings",
  income: "Income",
  expenses: "Expenses",
  invoices: "Invoices",
  leave: "Leave",
  attendance: "Attendance",
  payroll: "Payroll prep",
  general: "General",
  branches: "Branches",
  members: "Members",
  roles: "Roles & permissions",
  audit: "Audit log",
  automation: "Automation",
};

/** Parent segment → singular label to use for a following dynamic id segment. */
const DETAIL_LABELS: Record<string, string> = {
  contacts: "Contact",
  leads: "Lead",
  properties: "Building",
  sales: "Sale",
  leases: "Lease",
  maintenance: "Ticket",
  roles: "Role",
  reports: "Report",
};

function titleCase(segment: string): string {
  return segment
    .split("-")
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

export function Breadcrumbs() {
  const pathname = usePathname();
  const segments = pathname.split("/").filter(Boolean);
  if (segments.length === 0) return null;

  let hrefAcc = "";
  const crumbs = segments.map((segment, index) => {
    hrefAcc += `/${segment}`;
    const known = LABELS[segment];
    if (known) return { label: known, href: hrefAcc };
    const parent = segments[index - 1];
    const label = (parent && DETAIL_LABELS[parent]) ?? titleCase(segment);
    return { label, href: hrefAcc };
  });

  return (
    <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-1.5">
      {crumbs.map((crumb, index) => {
        const isLast = index === crumbs.length - 1;
        return (
          <span key={crumb.href} className="flex min-w-0 items-center gap-1.5">
            {index > 0 && (
              <ChevronRight className="size-3.5 shrink-0 text-muted-foreground" />
            )}
            {isLast ? (
              <span className="truncate text-sm font-medium text-foreground">
                {crumb.label}
              </span>
            ) : (
              <Link
                href={crumb.href}
                className="truncate text-sm text-muted-foreground hover:text-foreground"
              >
                {crumb.label}
              </Link>
            )}
          </span>
        );
      })}
    </nav>
  );
}
