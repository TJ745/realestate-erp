"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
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
import { UserMenu } from "@/components/layout/user-menu";
import type {
  ShellMembership,
  ShellUser,
} from "@/components/layout/types";

export function AppSidebar({
  user,
  memberships,
  activeCompanyId,
  permissions,
}: {
  user: ShellUser;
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
                {section.items.map((item) => (
                  <SidebarMenuItem key={item.href}>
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
                        isActive={
                          pathname === item.href ||
                          pathname.startsWith(`${item.href}/`)
                        }
                      >
                        <Link href={item.href}>
                          <item.icon />
                          <span>{item.title}</span>
                        </Link>
                      </SidebarMenuButton>
                    )}
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        ))}
      </SidebarContent>
      <SidebarFooter>
        <UserMenu user={user} />
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  );
}
