"use server";

import { randomBytes } from "node:crypto";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { writeAuditLog } from "@/lib/audit";
import { env } from "@/lib/env";
import { sendInvitationEmail } from "@/lib/mailer";
import { ActionError, createCompanyAction } from "@/lib/safe-action";

const PORTAL_ROLES = {
  OWNER: "Owner (Portal)",
  TENANT: "Tenant (Portal)",
  VENDOR: "Vendor (Portal)",
} as const;

const invitePortalSchema = z
  .object({
    kind: z.enum(["OWNER", "TENANT", "VENDOR"]),
    contactId: z.string().optional(),
    vendorId: z.string().optional(),
  })
  .refine(
    (data) =>
      data.kind === "VENDOR" ? Boolean(data.vendorId) : Boolean(data.contactId),
    { message: "Missing the record to invite" },
  );

/**
 * Invites a contact (owner/tenant) or vendor into their portal. Creates a
 * standard invitation carrying the identity link; portal logins do not
 * count against the plan's seat limit.
 */
export const invitePortalUser = createCompanyAction({
  schema: invitePortalSchema,
  permission: "member:invite",
  handler: async (input, { ctx, db, companyId }) => {
    let email: string | null = null;
    let displayName = "";
    let contactId: string | null = null;
    let vendorId: string | null = null;

    if (input.kind === "VENDOR") {
      const vendor = await db.vendor.findUnique({
        where: { id: input.vendorId! },
      });
      if (!vendor) throw new ActionError("Vendor not found.");
      email = vendor.email;
      displayName = vendor.name;
      vendorId = vendor.id;
    } else {
      const contact = await db.contact.findUnique({
        where: { id: input.contactId! },
      });
      if (!contact || contact.status !== "ACTIVE") {
        throw new ActionError("Contact not found or archived.");
      }
      email = contact.email;
      displayName = `${contact.firstName} ${contact.lastName}`;
      contactId = contact.id;
    }
    if (!email) {
      throw new ActionError(
        `${displayName} has no email on file — add one first.`,
      );
    }
    email = email.toLowerCase();

    const role = await db.role.findFirst({
      where: { name: PORTAL_ROLES[input.kind], isSystem: true },
    });
    if (!role) {
      throw new ActionError(
        `The "${PORTAL_ROLES[input.kind]}" role is missing — recreate it in Settings → Roles.`,
      );
    }

    // Already a portal member for this record?
    const existing = await db.membership.findFirst({
      where: contactId ? { contactId } : { vendorId },
      select: { id: true },
    });
    if (existing) {
      throw new ActionError(`${displayName} already has portal access.`);
    }

    const token = randomBytes(24).toString("base64url");
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    await db.invitation.upsert({
      where: { companyId_email: { companyId, email } },
      create: {
        companyId,
        email,
        roleId: role.id,
        // Portal accounts aren't tied to an office branch.
        branchId: null,
        token,
        expiresAt,
        invitedById: ctx.user.id,
        contactId,
        vendorId,
      },
      update: {
        roleId: role.id,
        // Clear any branch left over from a prior (e.g. staff) invitation
        // to this same email — reusing the row must not leak that state.
        branchId: null,
        token,
        expiresAt,
        status: "PENDING",
        invitedById: ctx.user.id,
        contactId,
        vendorId,
      },
    });

    const emailSent = await sendInvitationEmail({
      to: email,
      companyName: ctx.membership.company.name,
      inviterName: ctx.user.name,
      roleName: `${input.kind.charAt(0)}${input.kind.slice(1).toLowerCase()} portal`,
      acceptUrl: `${env.NEXT_PUBLIC_APP_URL}/accept-invitation/${token}`,
    });

    await writeAuditLog({
      companyId,
      actorId: ctx.user.id,
      action: "portal.invite",
      entityType: "Invitation",
      after: { email, kind: input.kind, target: displayName },
    });
    revalidatePath("/settings/members");
    return { emailSent };
  },
});
