import type { Metadata } from "next";

import { hasPermission, requirePermission } from "@/lib/auth/session";
import { prisma } from "@/lib/db";
import { InvitationsTable } from "@/modules/members/components/invitations-table";
import { InviteMemberDialog } from "@/modules/members/components/invite-member-dialog";
import { MembersTable } from "@/modules/members/components/members-table";
import type {
  BranchOption,
  InvitationRow,
  MemberRow,
  RoleOption,
} from "@/modules/members/types";

export const metadata: Metadata = { title: "Members" };

export default async function MembersPage() {
  const ctx = await requirePermission("member:view");
  const companyId = ctx.membership.companyId;

  const [memberships, invitations, roles, branches] = await Promise.all([
    prisma.membership.findMany({
      where: { companyId },
      include: {
        user: { select: { id: true, name: true, email: true, image: true } },
        role: { select: { id: true, name: true } },
        branch: { select: { id: true, name: true } },
      },
      orderBy: { createdAt: "asc" },
    }),
    prisma.invitation.findMany({
      where: { companyId, status: "PENDING", expiresAt: { gt: new Date() } },
      include: {
        role: { select: { name: true } },
        invitedBy: { select: { name: true } },
      },
      orderBy: { createdAt: "desc" },
    }),
    prisma.role.findMany({
      where: { companyId },
      select: { id: true, name: true },
      orderBy: { name: "asc" },
    }),
    prisma.branch.findMany({
      where: { companyId, status: "ACTIVE" },
      select: { id: true, name: true },
      orderBy: [{ isHeadquarters: "desc" }, { name: "asc" }],
    }),
  ]);

  const memberRows: MemberRow[] = memberships.map((m) => ({
    membershipId: m.id,
    userId: m.user.id,
    name: m.user.name,
    email: m.user.email,
    image: m.user.image,
    roleId: m.role.id,
    roleName: m.role.name,
    branchId: m.branch?.id ?? null,
    branchName: m.branch?.name ?? null,
    joinedAt: m.createdAt.toISOString(),
    isSelf: m.user.id === ctx.user.id,
  }));

  const invitationRows: InvitationRow[] = invitations.map((i) => ({
    id: i.id,
    email: i.email,
    roleName: i.role.name,
    invitedByName: i.invitedBy.name,
    expiresAt: i.expiresAt.toISOString(),
  }));

  const roleOptions: RoleOption[] = roles;
  const branchOptions: BranchOption[] = branches;
  const canInvite = hasPermission(ctx, "member:invite");

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          {memberRows.length} member{memberRows.length === 1 ? "" : "s"}
        </p>
        {canInvite && (
          <InviteMemberDialog roles={roleOptions} branches={branchOptions} />
        )}
      </div>
      <MembersTable
        members={memberRows}
        roles={roleOptions}
        canUpdate={hasPermission(ctx, "member:update")}
        canRemove={hasPermission(ctx, "member:remove")}
      />
      <InvitationsTable invitations={invitationRows} canRevoke={canInvite} />
    </div>
  );
}
