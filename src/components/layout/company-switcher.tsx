"use client";

import { Building2, Check, ChevronsUpDown, Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar";
import { setActiveCompany } from "@/modules/companies/actions";
import type { ShellMembership } from "@/components/layout/types";

export function CompanySwitcher({
  memberships,
  activeCompanyId,
}: {
  memberships: ShellMembership[];
  activeCompanyId: string;
}) {
  const router = useRouter();
  const [switching, setSwitching] = useState(false);
  const active =
    memberships.find((m) => m.companyId === activeCompanyId) ?? memberships[0];

  async function handleSwitch(companyId: string) {
    if (companyId === activeCompanyId || switching) return;
    setSwitching(true);
    const result = await setActiveCompany({ companyId });
    if (!result.ok) {
      setSwitching(false);
      toast.error(result.error);
      return;
    }
    // Switching companies changes nearly everything on screen (nav
    // permissions, every tenant-scoped query). A client-side
    // push+refresh can land on a cached router segment and silently
    // show stale data until a manual reload — force a real navigation
    // instead so the next paint is guaranteed fresh.
    window.location.assign("/dashboard");
  }

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <SidebarMenuButton
              size="lg"
              className="data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground"
            >
              <div className="flex aspect-square size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                <Building2 className="size-4" />
              </div>
              <div className="grid flex-1 text-left text-sm leading-tight">
                <span className="truncate font-medium">
                  {active?.companyName}
                </span>
                <span className="truncate text-xs text-muted-foreground">
                  {active?.roleName}
                </span>
              </div>
              <ChevronsUpDown className="ml-auto size-4" />
            </SidebarMenuButton>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            className="w-(--radix-dropdown-menu-trigger-width) min-w-56"
            align="start"
          >
            <DropdownMenuLabel className="text-xs text-muted-foreground">
              Companies
            </DropdownMenuLabel>
            {memberships.map((m) => (
              <DropdownMenuItem
                key={m.companyId}
                onSelect={() => handleSwitch(m.companyId)}
                className="gap-2"
              >
                <span className="flex-1 truncate">{m.companyName}</span>
                {m.companyId === activeCompanyId && (
                  <Check className="size-4" />
                )}
              </DropdownMenuItem>
            ))}
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={() => router.push("/onboarding/new")}>
              <Plus className="size-4" />
              New company
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
    </SidebarMenu>
  );
}
