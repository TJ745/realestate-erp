"use server";

import { prisma } from "@/lib/db";
import type { ActionResult } from "@/lib/safe-action";
import {
  submitPropertyInquirySchema,
  type SubmitPropertyInquiryInput,
} from "@/modules/public-site/schemas";

/**
 * The one deliberately-anonymous write in this codebase: a visitor on the
 * public listing site has no session, so this can't go through
 * `createCompanyAction`/`createUserAction` (both require one). The target
 * unit's `companyId` is resolved server-side from the (published) unit
 * itself — never trusted from the client — mirroring the "raw prisma +
 * explicit companyId" shape already used in `src/modules/portal/queries.ts`.
 */
export async function submitPropertyInquiry(
  rawInput: SubmitPropertyInquiryInput,
): Promise<ActionResult<{ id: string }>> {
  const parsed = submitPropertyInquirySchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      ok: false,
      error: "Validation failed. Check the highlighted fields.",
      fieldErrors: parsed.error.flatten().fieldErrors as Record<
        string,
        string[]
      >,
    };
  }
  const input = parsed.data;

  const unit = await prisma.unit.findUnique({
    where: { id: input.unitId },
    select: { id: true, companyId: true, isPublished: true },
  });
  if (!unit || !unit.isPublished) {
    return { ok: false, error: "This listing is no longer available." };
  }

  try {
    const inquiry = await prisma.propertyInquiry.create({
      data: {
        companyId: unit.companyId,
        unitId: unit.id,
        name: input.name,
        email: input.email,
        phone: input.phone,
        message: input.message,
      },
    });
    return { ok: true, data: { id: inquiry.id } };
  } catch (error) {
    console.error("[public-site] inquiry submission failed", error);
    return { ok: false, error: "Something went wrong. Please try again." };
  }
}
