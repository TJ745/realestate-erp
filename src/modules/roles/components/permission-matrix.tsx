"use client";

import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import {
  PERMISSION_CATALOG,
  type PermissionResource,
} from "@/lib/permissions/catalog";

const RESOURCE_LABELS: Record<PermissionResource, string> = {
  company: "Company",
  branch: "Branches",
  member: "Members",
  role: "Roles",
  audit: "Audit log",
  settings: "Settings",
  dashboard: "Dashboard",
  report: "Reports",
  contact: "Contacts",
  lead: "Leads",
  property: "Properties",
  unit: "Units",
  inquiry: "Listing inquiries",
  sale: "Sales",
  lease: "Leases",
  tenant: "Tenants",
  owner: "Owners",
  maintenance: "Maintenance",
  vendor: "Vendors",
  accounting: "Accounting",
  commission: "Commissions",
  hr: "HR",
  document: "Documents",
  calendar: "Calendar",
  automation: "Automation",
  ai_assistant: "AI Assistant",
};

function actionLabel(action: string): string {
  return action.replace(/_/g, " ").replace(/^./, (c) => c.toUpperCase());
}

export function PermissionMatrix({
  selected,
  onChange,
  disabled,
}: {
  selected: Set<string>;
  onChange: (next: Set<string>) => void;
  disabled?: boolean;
}) {
  function toggle(permission: string, checked: boolean) {
    const next = new Set(selected);
    if (checked) next.add(permission);
    else next.delete(permission);
    onChange(next);
  }

  function toggleGroup(resource: PermissionResource, checked: boolean) {
    const next = new Set(selected);
    for (const action of PERMISSION_CATALOG[resource]) {
      const key = `${resource}:${action}`;
      if (checked) next.add(key);
      else next.delete(key);
    }
    onChange(next);
  }

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {(
        Object.keys(PERMISSION_CATALOG) as PermissionResource[]
      ).map((resource) => {
        const actions = PERMISSION_CATALOG[resource];
        const keys = actions.map((a) => `${resource}:${a}`);
        const allChecked = keys.every((k) => selected.has(k));
        const someChecked = keys.some((k) => selected.has(k));

        return (
          <div key={resource} className="rounded-md border p-4">
            <div className="mb-3 flex items-center gap-2">
              <Checkbox
                id={`group-${resource}`}
                checked={allChecked ? true : someChecked ? "indeterminate" : false}
                onCheckedChange={(checked) =>
                  toggleGroup(resource, checked === true)
                }
                disabled={disabled}
              />
              <Label
                htmlFor={`group-${resource}`}
                className="text-sm font-semibold"
              >
                {RESOURCE_LABELS[resource]}
              </Label>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {actions.map((action) => {
                const key = `${resource}:${action}`;
                return (
                  <div key={key} className="flex items-center gap-2">
                    <Checkbox
                      id={key}
                      checked={selected.has(key)}
                      onCheckedChange={(checked) =>
                        toggle(key, checked === true)
                      }
                      disabled={disabled}
                    />
                    <Label
                      htmlFor={key}
                      className="text-sm font-normal text-muted-foreground"
                    >
                      {actionLabel(action)}
                    </Label>
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}
