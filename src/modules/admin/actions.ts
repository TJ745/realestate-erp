"use server";

import { prisma } from "@/lib/db";
import { writeAuditLog } from "@/lib/audit";
import { env } from "@/lib/env";
import { sendAccessApprovedEmail } from "@/lib/mailer";
import { ActionError, createSuperAdminAction } from "@/lib/safe-action";
import {
  reviewAccessRequestSchema,
  updateCompanyStatusSchema,
} from "@/modules/admin/schemas";

export const reviewAccessRequest = createSuperAdminAction({
  schema: reviewAccessRequestSchema,
  handler: async (input, ctx) => {
    const request = await prisma.accessRequest.findUnique({
      where: { id: input.id },
    });
    if (!request) throw new ActionError("Request not found.");
    if (request.status !== "PENDING") {
      throw new ActionError("This request was already reviewed.");
    }

    const updated = await prisma.accessRequest.update({
      where: { id: input.id },
      data: {
        status: input.decision,
        reviewedById: ctx.user.id,
        reviewedAt: new Date(),
      },
    });

    if (input.decision === "APPROVED") {
      await sendAccessApprovedEmail({
        to: updated.email,
        name: updated.name,
        signUpUrl: `${env.NEXT_PUBLIC_APP_URL}/sign-up`,
      });
    }

    await writeAuditLog({
      actorId: ctx.user.id,
      action: `access_request.${input.decision.toLowerCase()}`,
      entityType: "AccessRequest",
      entityId: updated.id,
      after: { status: updated.status },
    });

    return { id: updated.id, status: updated.status };
  },
});

export const updateCompanyStatus = createSuperAdminAction({
  schema: updateCompanyStatusSchema,
  handler: async (input, ctx) => {
    const company = await prisma.company.update({
      where: { id: input.companyId },
      data: { status: input.status },
    });

    await writeAuditLog({
      companyId: company.id,
      actorId: ctx.user.id,
      action: "company.status_change",
      entityType: "Company",
      entityId: company.id,
      after: { status: company.status },
    });

    return { id: company.id, status: company.status };
  },
});
