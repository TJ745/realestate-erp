import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { hasPermission, requirePermission } from "@/lib/auth/session";
import { prisma } from "@/lib/db";
import {
  RoleEditor,
  type RoleDetail,
} from "@/modules/roles/components/role-editor";

export const metadata: Metadata = { title: "Edit role" };

export default async function RoleDetailPage({
  params,
}: {
  params: Promise<{ roleId: string }>;
}) {
  const { roleId } = await params;
  const ctx = await requirePermission("role:view");

  const role = await prisma.role.findFirst({
    where: { id: roleId, companyId: ctx.membership.companyId },
    include: { _count: { select: { memberships: true } } },
  });
  if (!role) notFound();

  const detail: RoleDetail = {
    id: role.id,
    name: role.name,
    description: role.description,
    isSystem: role.isSystem,
    isLocked: role.isSystem && role.name === "Company Owner",
    permissions: role.permissions,
    memberCount: role._count.memberships,
  };

  return (
    <RoleEditor
      role={detail}
      canUpdate={hasPermission(ctx, "role:update")}
      canDelete={hasPermission(ctx, "role:delete")}
    />
  );
}
