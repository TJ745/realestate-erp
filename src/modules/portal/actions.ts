"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { writeAuditLog } from "@/lib/audit";
import { ActionError, createCompanyAction } from "@/lib/safe-action";

const portalRequestSchema = z.object({
  leaseId: z.string().min(1, "Pick which lease this is about"),
  title: z.string().min(3, "Title must be at least 3 characters").max(160),
  description: z
    .string()
    .max(2000)
    .transform((v) => v || null),
  priority: z.enum(["LOW", "MEDIUM", "HIGH", "URGENT"]),
});

/**
 * Tenant-portal maintenance request. The unit/building come from the
 * caller's OWN lease (verified against the membership's contactId), so a
 * tenant can never open tickets against someone else's property.
 */
export const createPortalRequest = createCompanyAction({
  schema: portalRequestSchema,
  permission: "maintenance:create",
  handler: async (input, { ctx, db, companyId }) => {
    const contactId = ctx.membership.contactId;
    if (!contactId) {
      throw new ActionError("Only tenant portal accounts can raise requests.");
    }
    const lease = await db.lease.findFirst({
      where: { id: input.leaseId, tenantId: contactId },
      include: { unit: { select: { id: true, buildingId: true } } },
    });
    if (!lease) throw new ActionError("That lease isn't yours.");

    let ticket;
    for (let attempt = 0; ; attempt++) {
      const year = new Date().getFullYear();
      const count = await db.maintenanceTicket.count({
        where: { ticketNumber: { startsWith: `M-${year}-` } },
      });
      const ticketNumber = `M-${year}-${String(count + 1).padStart(4, "0")}`;
      try {
        ticket = await db.maintenanceTicket.create({
          data: {
            companyId,
            ticketNumber,
            title: input.title,
            description: input.description,
            priority: input.priority,
            unitId: lease.unit.id,
            buildingId: lease.unit.buildingId,
            tenantContactId: contactId,
            requestedById: ctx.user.id,
          },
        });
        break;
      } catch (error) {
        const isUnique =
          typeof error === "object" &&
          error !== null &&
          "code" in error &&
          (error as { code: string }).code === "P2002";
        if (isUnique && attempt < 3) continue;
        throw error;
      }
    }

    await db.ticketUpdate.create({
      data: {
        companyId,
        ticketId: ticket.id,
        userId: ctx.user.id,
        isSystem: true,
        content: "Request submitted via tenant portal",
      },
    });
    await writeAuditLog({
      companyId,
      actorId: ctx.user.id,
      action: "maintenance.create",
      entityType: "MaintenanceTicket",
      entityId: ticket.id,
      after: { ticketNumber: ticket.ticketNumber, source: "tenant_portal" },
    });
    revalidatePath("/portal");
    return { id: ticket.id, ticketNumber: ticket.ticketNumber };
  },
});
