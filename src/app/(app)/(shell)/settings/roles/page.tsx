import type { Metadata } from "next";
import { ChevronRight } from "lucide-react";
import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { hasPermission, requirePermission } from "@/lib/auth/session";
import { prisma } from "@/lib/db";
import { CreateRoleDialog } from "@/modules/roles/components/create-role-dialog";

export const metadata: Metadata = { title: "Roles" };

export default async function RolesPage() {
  const ctx = await requirePermission("role:view");

  const roles = await prisma.role.findMany({
    where: { companyId: ctx.membership.companyId },
    include: { _count: { select: { memberships: true } } },
    orderBy: [{ isSystem: "desc" }, { name: "asc" }],
  });

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          {roles.length} role{roles.length === 1 ? "" : "s"} — system roles are
          seeded defaults; custom roles are fully yours.
        </p>
        {hasPermission(ctx, "role:create") && <CreateRoleDialog />}
      </div>
      <div className="divide-y rounded-md border">
        {roles.map((role) => (
          <Link
            key={role.id}
            href={`/settings/roles/${role.id}`}
            className="flex items-center gap-3 p-4 transition-colors hover:bg-accent/50"
          >
            <div className="flex-1">
              <div className="flex items-center gap-2">
                <span className="font-medium">{role.name}</span>
                {role.isSystem && <Badge variant="secondary">System</Badge>}
              </div>
              {role.description && (
                <p className="text-sm text-muted-foreground">
                  {role.description}
                </p>
              )}
            </div>
            <div className="text-right text-sm text-muted-foreground">
              <div>{role._count.memberships} members</div>
              <div>{role.permissions.length} permissions</div>
            </div>
            <ChevronRight className="size-4 text-muted-foreground" />
          </Link>
        ))}
      </div>
    </div>
  );
}
