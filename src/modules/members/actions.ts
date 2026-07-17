"use server";

import { randomBytes } from "node:crypto";

import { revalidatePath } from "next/cache";

import { writeAuditLog } from "@/lib/audit";
import { prisma } from "@/lib/db";
import { env } from "@/lib/env";
import { sendInvitationEmail } from "@/lib/mailer";
import {
  ActionError,
  createCompanyAction,
  createUserAction,
} from "@/lib/safe-action";
import type { TenantDb } from "@/lib/tenant";
import {
  acceptInvitationSchema,
  inviteMemberSchema,
  removeMemberSchema,
  revokeInvitationSchema,
  updateMemberSchema,
} from "@/modules/members/schemas";

/** The protected owner role — every company must keep at least one. */
const OWNER_ROLE_NAME = "Company Owner";

async function countOtherOwners(
  db: TenantDb,
  excludeMembershipId: string,
): Promise<number> {
  return db.membership.count({
    where: {
      id: { not: excludeMembershipId },
      status: "ACTIVE",
      role: { name: OWNER_ROLE_NAME, isSystem: true },
    },
  });
}

export const inviteMember = createCompanyAction({
  schema: inviteMemberSchema,
  permission: "member:invite",
  handler: async (input, { ctx, db, companyId }) => {
    const role = await db.role.findUnique({ where: { id: input.roleId } });
    if (!role) throw new ActionError("Selected role not found.");
    if (input.branchId) {
      const branch = await db.branch.findUnique({
        where: { id: input.branchId },
      });
      if (!branch) throw new ActionError("Selected branch not found.");
    }

    const existingUser = await prisma.user.findUnique({
      where: { email: input.email },
      select: { id: true },
    });
    if (existingUser) {
      const existingMembership = await db.membership.findFirst({
        where: { userId: existingUser.id },
      });
      if (existingMembership) {
        throw new ActionError("That person is already a member.");
      }
    }

    // Seat enforcement: active members + outstanding invitations.
    const subscription = await prisma.subscription.findUnique({
      where: { companyId },
      select: { seats: true },
    });
    if (subscription) {
      const [members, pendingInvites] = await Promise.all([
        db.membership.count({ where: { status: "ACTIVE" } }),
        db.invitation.count({
          where: {
            status: "PENDING",
            email: { not: input.email },
            expiresAt: { gt: new Date() },
          },
        }),
      ]);
      if (members + pendingInvites >= subscription.seats) {
        throw new ActionError(
          `All ${subscription.seats} seats are taken. Upgrade your plan to invite more members.`,
        );
      }
    }

    const token = randomBytes(24).toString("base64url");
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

    // One invitation per email per company — re-inviting refreshes it.
    await db.invitation.upsert({
      where: { companyId_email: { companyId, email: input.email } },
      create: {
        companyId,
        email: input.email,
        roleId: input.roleId,
        branchId: input.branchId,
        token,
        expiresAt,
        invitedById: ctx.user.id,
      },
      update: {
        roleId: input.roleId,
        branchId: input.branchId,
        token,
        expiresAt,
        status: "PENDING",
        invitedById: ctx.user.id,
      },
    });

    const emailSent = await sendInvitationEmail({
      to: input.email,
      companyName: ctx.membership.company.name,
      inviterName: ctx.user.name,
      roleName: role.name,
      acceptUrl: `${env.NEXT_PUBLIC_APP_URL}/accept-invitation/${token}`,
    });

    await writeAuditLog({
      companyId,
      actorId: ctx.user.id,
      action: "member.invite",
      entityType: "Invitation",
      after: { email: input.email, role: role.name },
    });
    revalidatePath("/settings/members");
    return { emailSent };
  },
});

export const updateMember = createCompanyAction({
  schema: updateMemberSchema,
  permission: "member:update",
  handler: async (input, { ctx, db, companyId }) => {
    const membership = await db.membership.findUnique({
      where: { id: input.membershipId },
      include: { role: true, user: { select: { name: true } } },
    });
    if (!membership) throw new ActionError("Member not found.");

    const newRole = await db.role.findUnique({ where: { id: input.roleId } });
    if (!newRole) throw new ActionError("Selected role not found.");
    if (input.branchId) {
      const branch = await db.branch.findUnique({
        where: { id: input.branchId },
      });
      if (!branch) throw new ActionError("Selected branch not found.");
    }

    const wasOwner =
      membership.role.name === OWNER_ROLE_NAME && membership.role.isSystem;
    const staysOwner = newRole.name === OWNER_ROLE_NAME && newRole.isSystem;
    if (wasOwner && !staysOwner) {
      const others = await countOtherOwners(db, membership.id);
      if (others === 0) {
        throw new ActionError(
          "A company must keep at least one Company Owner.",
        );
      }
    }

    await db.membership.update({
      where: { id: input.membershipId },
      data: { roleId: input.roleId, branchId: input.branchId },
    });

    await writeAuditLog({
      companyId,
      actorId: ctx.user.id,
      action: "member.update",
      entityType: "Membership",
      entityId: membership.id,
      before: { role: membership.role.name },
      after: { role: newRole.name },
    });
    revalidatePath("/settings/members");
    return { membershipId: membership.id };
  },
});

export const removeMember = createCompanyAction({
  schema: removeMemberSchema,
  permission: "member:remove",
  handler: async (input, { ctx, db, companyId }) => {
    const membership = await db.membership.findUnique({
      where: { id: input.membershipId },
      include: {
        role: true,
        user: { select: { id: true, name: true, email: true } },
      },
    });
    if (!membership) throw new ActionError("Member not found.");
    if (membership.user.id === ctx.user.id) {
      throw new ActionError("You cannot remove yourself.");
    }
    if (membership.role.name === OWNER_ROLE_NAME && membership.role.isSystem) {
      const others = await countOtherOwners(db, membership.id);
      if (others === 0) {
        throw new ActionError(
          "A company must keep at least one Company Owner.",
        );
      }
    }

    await prisma.$transaction(async (tx) => {
      await tx.membership.delete({ where: { id: membership.id } });
      // Don't leave the removed user pointed at a company they left.
      await tx.user.updateMany({
        where: { id: membership.user.id, activeCompanyId: companyId },
        data: { activeCompanyId: null },
      });
    });

    await writeAuditLog({
      companyId,
      actorId: ctx.user.id,
      action: "member.remove",
      entityType: "Membership",
      entityId: membership.id,
      before: { email: membership.user.email, role: membership.role.name },
    });
    revalidatePath("/settings/members");
    return { membershipId: membership.id };
  },
});

export const revokeInvitation = createCompanyAction({
  schema: revokeInvitationSchema,
  permission: "member:invite",
  handler: async (input, { ctx, db, companyId }) => {
    const invitation = await db.invitation.findUnique({
      where: { id: input.invitationId },
    });
    if (!invitation || invitation.status !== "PENDING") {
      throw new ActionError("Invitation not found or already handled.");
    }
    await db.invitation.update({
      where: { id: invitation.id },
      data: { status: "REVOKED" },
    });
    await writeAuditLog({
      companyId,
      actorId: ctx.user.id,
      action: "member.invitation_revoke",
      entityType: "Invitation",
      entityId: invitation.id,
      before: { email: invitation.email },
    });
    revalidatePath("/settings/members");
    return { invitationId: invitation.id };
  },
});

export const acceptInvitation = createUserAction({
  schema: acceptInvitationSchema,
  handler: async (input, ctx) => {
    const invitation = await prisma.invitation.findUnique({
      where: { token: input.token },
      include: { company: true, role: true },
    });
    if (!invitation || invitation.status !== "PENDING") {
      throw new ActionError("This invitation is no longer valid.");
    }
    if (invitation.expiresAt < new Date()) {
      await prisma.invitation.update({
        where: { id: invitation.id },
        data: { status: "EXPIRED" },
      });
      throw new ActionError("This invitation has expired. Ask for a new one.");
    }
    if (invitation.email.toLowerCase() !== ctx.user.email.toLowerCase()) {
      throw new ActionError(
        `This invitation was sent to ${invitation.email}. Sign in with that email to accept it.`,
      );
    }
    if (invitation.company.status !== "ACTIVE") {
      throw new ActionError("This company is not active.");
    }
    const alreadyMember = await prisma.membership.findUnique({
      where: {
        userId_companyId: {
          userId: ctx.user.id,
          companyId: invitation.companyId,
        },
      },
    });
    const isPortal = Boolean(invitation.contactId || invitation.vendorId);

    if (alreadyMember) {
      await prisma.invitation.update({
        where: { id: invitation.id },
        data: { status: "ACCEPTED" },
      });
      return { companyName: invitation.company.name, isPortal };
    }

    await prisma.$transaction(async (tx) => {
      await tx.membership.create({
        data: {
          userId: ctx.user.id,
          companyId: invitation.companyId,
          branchId: invitation.branchId,
          roleId: invitation.roleId,
          // Portal invitations link the login to its contact/vendor record.
          contactId: invitation.contactId,
          vendorId: invitation.vendorId,
        },
      });
      await tx.invitation.update({
        where: { id: invitation.id },
        data: { status: "ACCEPTED" },
      });
      await tx.user.update({
        where: { id: ctx.user.id },
        data: { activeCompanyId: invitation.companyId },
      });
    });

    await writeAuditLog({
      companyId: invitation.companyId,
      actorId: ctx.user.id,
      action: "member.invitation_accept",
      entityType: "Membership",
      after: { email: ctx.user.email, role: invitation.role.name },
    });
    return { companyName: invitation.company.name, isPortal };
  },
});
