import type { Metadata } from "next";

import { hasPermission, requirePermission } from "@/lib/auth/session";
import { prisma } from "@/lib/db";
import { BranchesTable } from "@/modules/branches/components/branches-table";
import type { BranchRow } from "@/modules/branches/components/branch-dialog";

export const metadata: Metadata = { title: "Branches" };

export default async function BranchesPage() {
  const ctx = await requirePermission("branch:view");

  const branches = await prisma.branch.findMany({
    where: { companyId: ctx.membership.companyId },
    include: { _count: { select: { memberships: true } } },
    orderBy: [{ isHeadquarters: "desc" }, { createdAt: "asc" }],
  });

  const rows: BranchRow[] = branches.map((b) => ({
    id: b.id,
    name: b.name,
    code: b.code,
    email: b.email,
    phone: b.phone,
    address: b.address,
    city: b.city,
    status: b.status,
    isHeadquarters: b.isHeadquarters,
    memberCount: b._count.memberships,
  }));

  return (
    <BranchesTable
      branches={rows}
      canCreate={hasPermission(ctx, "branch:create")}
      canUpdate={hasPermission(ctx, "branch:update")}
      canDelete={hasPermission(ctx, "branch:delete")}
    />
  );
}
