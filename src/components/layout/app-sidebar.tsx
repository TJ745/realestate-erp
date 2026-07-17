"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
} from "@/components/ui/sidebar";
import { CompanySwitcher } from "@/components/layout/company-switcher";
import { filterNavSections } from "@/components/layout/nav-config";
import type { ShellMembership } from "@/components/layout/types";
import { ACCENT } from "@/lib/module-colors";
import { cn } from "@/lib/utils";

export function AppSidebar({
  memberships,
  activeCompanyId,
  permissions,
}: {
  memberships: ShellMembership[];
  activeCompanyId: string;
  permissions: string[];
}) {
  const pathname = usePathname();
  const sections = filterNavSections(permissions);

  return (
    <Sidebar collapsible="icon" className="print:hidden">
      <SidebarHeader>
        <CompanySwitcher
          memberships={memberships}
          activeCompanyId={activeCompanyId}
        />
      </SidebarHeader>
      <SidebarContent>
        {sections.map((section) => (
          <SidebarGroup key={section.label}>
            <SidebarGroupLabel>{section.label}</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {section.items.map((item) => {
                  const isActive =
                    pathname === item.href ||
                    pathname.startsWith(`${item.href}/`);
                  const accent = ACCENT[item.color];
                  return (
                    <SidebarMenuItem key={item.href} className="relative">
                      {isActive && (
                        <span
                          className={cn(
                            "absolute top-1/2 left-0 h-4 w-0.5 -translate-y-1/2 rounded-full",
                            accent.indicator,
                          )}
                        />
                      )}
                      {item.soon ? (
                        <>
                          <SidebarMenuButton
                            disabled
                            tooltip={`${item.title} — coming soon`}
                            className="opacity-60"
                          >
                            <item.icon />
                            <span>{item.title}</span>
                          </SidebarMenuButton>
                          <SidebarMenuBadge className="text-muted-foreground">
                            Soon
                          </SidebarMenuBadge>
                        </>
                      ) : (
                        <SidebarMenuButton
                          asChild
                          tooltip={item.title}
                          isActive={isActive}
                        >
                          <Link href={item.href}>
                            <item.icon className={cn(isActive && accent.icon)} />
                            <span>{item.title}</span>
                          </Link>
                        </SidebarMenuButton>
                      )}
                    </SidebarMenuItem>
                  );
                })}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        ))}
      </SidebarContent>
      <SidebarRail />
    </Sidebar>
  );
}
