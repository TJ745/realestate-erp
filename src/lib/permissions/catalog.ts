/**
 * Permission catalog — the single source of truth for RBAC.
 *
 * Permissions are `resource:action` strings. Roles (per company,
 * customizable) store a subset of these keys in Role.permissions.
 * Every server action and query guard checks against this catalog,
 * so adding a module = adding its resource here first.
 */

export const PERMISSION_CATALOG = {
  // Platform & tenancy
  company: ["view", "update", "manage_billing"],
  branch: ["view", "create", "update", "delete"],
  member: ["view", "invite", "update", "remove"],
  role: ["view", "create", "update", "delete"],
  audit: ["view"],
  settings: ["view", "update"],

  // Dashboard & reporting
  dashboard: ["view", "customize"],
  report: ["view", "export"],

  // CRM & sales pipeline
  contact: ["view", "create", "update", "delete", "export"],
  lead: ["view", "create", "update", "delete", "assign", "export"],

  // Property management
  property: ["view", "create", "update", "delete", "export"],
  unit: ["view", "create", "update", "delete", "publish"],

  // Public listing site inquiries
  inquiry: ["view", "update"],

  // Sales & leasing
  sale: ["view", "create", "update", "delete", "approve", "export"],
  lease: ["view", "create", "update", "delete", "renew", "terminate", "export"],
  tenant: ["view", "create", "update", "delete"],
  owner: ["view", "create", "update", "delete"],

  // Operations
  maintenance: [
    "view",
    "create",
    "update",
    "delete",
    "approve",
    "assign",
    "complete",
  ],
  vendor: ["view", "create", "update", "delete", "rate"],

  // Finance
  accounting: ["view", "create", "update", "delete", "approve", "export"],
  commission: ["view", "manage"],

  // HR
  hr: ["view", "create", "update", "delete"],

  // Cross-cutting
  document: ["view", "upload", "update", "delete"],
  calendar: ["view", "manage"],
  automation: ["view", "manage"],
  ai_assistant: ["use"],
} as const;

export type PermissionResource = keyof typeof PERMISSION_CATALOG;

export type Permission = {
  [R in PermissionResource]: `${R}:${(typeof PERMISSION_CATALOG)[R][number]}`;
}[PermissionResource];

export const ALL_PERMISSIONS: Permission[] = Object.entries(
  PERMISSION_CATALOG,
).flatMap(([resource, actions]) =>
  actions.map((action) => `${resource}:${action}` as Permission),
);

export function isValidPermission(value: string): value is Permission {
  return (ALL_PERMISSIONS as string[]).includes(value);
}

/** Expand a resource to all of its permissions (used by role templates). */
function all<R extends PermissionResource>(resource: R): Permission[] {
  return PERMISSION_CATALOG[resource].map(
    (action) => `${resource}:${action}` as Permission,
  );
}

/**
 * Default role templates seeded for every new company.
 * They are starting points — companies can edit any non-Owner role.
 */
export const ROLE_TEMPLATES: {
  name: string;
  description: string;
  isSystem: boolean;
  permissions: Permission[];
}[] = [
  {
    name: "Company Owner",
    description: "Full access to everything in the company, including billing.",
    isSystem: true,
    permissions: ALL_PERMISSIONS,
  },
  {
    name: "CEO",
    description: "Full operational access; billing excluded.",
    isSystem: true,
    permissions: ALL_PERMISSIONS.filter((p) => p !== "company:manage_billing"),
  },
  {
    name: "Branch Manager",
    description: "Manages a branch: teams, listings, deals, and operations.",
    isSystem: true,
    permissions: [
      "dashboard:view",
      "dashboard:customize",
      "report:view",
      "report:export",
      "member:view",
      "branch:view",
      ...all("contact"),
      ...all("lead"),
      ...all("property"),
      ...all("unit"),
      ...all("sale"),
      ...all("lease"),
      ...all("tenant"),
      ...all("owner"),
      ...all("maintenance"),
      ...all("vendor"),
      "accounting:view",
      "commission:view",
      ...all("document"),
      ...all("calendar"),
      ...all("inquiry"),
      "automation:view",
      "ai_assistant:use",
    ],
  },
  {
    name: "Property Manager",
    description: "Runs buildings and units: occupancy, tenants, maintenance.",
    isSystem: true,
    permissions: [
      "dashboard:view",
      "report:view",
      ...all("property"),
      ...all("unit"),
      ...all("lease"),
      ...all("tenant"),
      ...all("owner"),
      ...all("maintenance"),
      "vendor:view",
      "vendor:rate",
      ...all("document"),
      "calendar:view",
      "calendar:manage",
      ...all("inquiry"),
      "ai_assistant:use",
    ],
  },
  {
    name: "Sales Manager",
    description: "Owns the sales pipeline, offers, and agent performance.",
    isSystem: true,
    permissions: [
      "dashboard:view",
      "report:view",
      "report:export",
      "member:view",
      ...all("contact"),
      ...all("lead"),
      "property:view",
      "unit:view",
      ...all("sale"),
      "commission:view",
      "commission:manage",
      "document:view",
      "document:upload",
      "calendar:view",
      "calendar:manage",
      "inquiry:view",
      "ai_assistant:use",
    ],
  },
  {
    name: "Leasing Manager",
    description: "Owns leases, renewals, deposits, and rent schedules.",
    isSystem: true,
    permissions: [
      "dashboard:view",
      "report:view",
      ...all("contact"),
      "lead:view",
      "lead:update",
      "property:view",
      "unit:view",
      ...all("lease"),
      ...all("tenant"),
      "owner:view",
      "accounting:view",
      "document:view",
      "document:upload",
      "calendar:view",
      "calendar:manage",
      "ai_assistant:use",
    ],
  },
  {
    name: "Accountant",
    description: "Rent collection, invoices, expenses, and financial reports.",
    isSystem: true,
    permissions: [
      "dashboard:view",
      "report:view",
      "report:export",
      ...all("accounting"),
      "commission:view",
      "lease:view",
      "sale:view",
      "tenant:view",
      "owner:view",
      "vendor:view",
      "document:view",
      "document:upload",
    ],
  },
  {
    name: "HR",
    description: "Employees, attendance, leave, and payroll preparation.",
    isSystem: true,
    permissions: [
      "dashboard:view",
      "member:view",
      ...all("hr"),
      "document:view",
      "document:upload",
      "calendar:view",
    ],
  },
  {
    name: "Agent",
    description: "Works leads, viewings, and their own listings and deals.",
    isSystem: true,
    permissions: [
      "dashboard:view",
      "contact:view",
      "contact:create",
      "contact:update",
      "lead:view",
      "lead:create",
      "lead:update",
      "property:view",
      "unit:view",
      "sale:view",
      "sale:create",
      "lease:view",
      "commission:view",
      "document:view",
      "document:upload",
      "calendar:view",
      "calendar:manage",
      "inquiry:view",
      "ai_assistant:use",
    ],
  },
  {
    name: "Maintenance Manager",
    description: "Approves, assigns, and tracks maintenance work.",
    isSystem: true,
    permissions: [
      "dashboard:view",
      "property:view",
      "unit:view",
      "tenant:view",
      ...all("maintenance"),
      ...all("vendor"),
      "document:view",
      "document:upload",
      "calendar:view",
    ],
  },
  {
    name: "Technician",
    description: "Executes assigned maintenance jobs and uploads evidence.",
    isSystem: true,
    permissions: [
      "maintenance:view",
      "maintenance:update",
      "maintenance:complete",
      "document:view",
      "document:upload",
      "calendar:view",
    ],
  },
  {
    name: "Receptionist",
    description: "Front desk: contacts, appointments, and basic lookups.",
    isSystem: true,
    permissions: [
      "contact:view",
      "contact:create",
      "lead:view",
      "lead:create",
      "property:view",
      "unit:view",
      "calendar:view",
      "calendar:manage",
    ],
  },
  {
    name: "Owner (Portal)",
    description: "Property owner portal: statements, occupancy, approvals.",
    isSystem: true,
    permissions: [
      "report:view",
      "maintenance:view",
      "maintenance:approve",
      "document:view",
    ],
  },
  {
    name: "Tenant (Portal)",
    description: "Tenant portal: lease, payments, and maintenance requests.",
    isSystem: true,
    permissions: ["maintenance:view", "maintenance:create", "document:view"],
  },
  {
    name: "Vendor (Portal)",
    description: "Vendor portal: assigned jobs and invoicing.",
    isSystem: true,
    permissions: [
      "maintenance:view",
      "maintenance:update",
      "maintenance:complete",
      "document:view",
      "document:upload",
    ],
  },
];
