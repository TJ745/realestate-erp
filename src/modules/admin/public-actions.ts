"use server";

import { prisma } from "@/lib/db";
import type { ActionResult } from "@/lib/safe-action";
import {
  accessRequestSchema,
  type AccessRequestInput,
} from "@/modules/admin/schemas";

/**
 * Anonymous write from the public `/request-access` form — no session
 * exists here, so this can't go through `createUserAction`/
 * `createCompanyAction` (both require one), mirroring the same shape as
 * `submitPropertyInquiry` in `src/modules/public-site/actions.ts`.
 */
export async function submitAccessRequest(
  rawInput: AccessRequestInput,
): Promise<ActionResult<{ id: string }>> {
  const parsed = accessRequestSchema.safeParse(rawInput);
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

  try {
    const request = await prisma.accessRequest.create({
      data: {
        name: input.name,
        email: input.email,
        companyName: input.companyName,
        phone: input.phone,
        message: input.message,
      },
    });
    return { ok: true, data: { id: request.id } };
  } catch (error) {
    console.error("[admin] access request submission failed", error);
    return { ok: false, error: "Something went wrong. Please try again." };
  }
}
