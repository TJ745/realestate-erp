"use server";

import { revalidatePath } from "next/cache";

import { writeAuditLog } from "@/lib/audit";
import { prisma } from "@/lib/db";
import { ActionError, createCompanyAction } from "@/lib/safe-action";
import type { TenantDb } from "@/lib/tenant";
import {
  addFloorsSchema,
  createBuildingSchema,
  createUnitSchema,
  deleteBuildingSchema,
  deleteFloorSchema,
  deletePortfolioSchema,
  deleteUnitSchema,
  markInquiryRespondedSchema,
  portfolioSchema,
  publishUnitSchema,
  setUnitFeaturedSchema,
  setUnitStatusSchema,
  unpublishUnitSchema,
  updateBuildingSchema,
  updatePortfolioSchema,
  updateUnitSchema,
} from "@/modules/properties/schemas";

function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)+/g, "")
    .slice(0, 64);
}

/** Slugs are unique across ALL companies — the public listing site is one shared marketplace. */
async function uniqueUnitSlug(base: string): Promise<string> {
  const seed = slugify(base) || "listing";
  const taken = await prisma.unit.findMany({
    where: { slug: { startsWith: seed } },
    select: { slug: true },
  });
  const slugs = new Set(taken.map((u) => u.slug));
  if (!slugs.has(seed)) return seed;
  for (let i = 2; ; i++) {
    const candidate = `${seed}-${i}`;
    if (!slugs.has(candidate)) return candidate;
  }
}

function isUniqueViolation(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code: string }).code === "P2002"
  );
}

/** Owner must be an active tenant contact; agent an active member. */
async function assertPeople(
  db: TenantDb,
  companyId: string,
  ownerId: string | null,
  agentId: string | null,
) {
  if (ownerId) {
    const owner = await db.contact.findUnique({
      where: { id: ownerId },
      select: { id: true, status: true },
    });
    if (!owner || owner.status !== "ACTIVE") {
      throw new ActionError("Owner contact not found or archived.");
    }
  }
  if (agentId) {
    const membership = await prisma.membership.findFirst({
      where: { companyId, userId: agentId, status: "ACTIVE" },
      select: { id: true },
    });
    if (!membership) {
      throw new ActionError("Agent is not an active member.");
    }
  }
}

// ---------------------------------------------------------------
// Portfolios
// ---------------------------------------------------------------

export const createPortfolio = createCompanyAction({
  schema: portfolioSchema,
  permission: "property:create",
  handler: async (input, { ctx, db, companyId }) => {
    let portfolio;
    try {
      portfolio = await db.portfolio.create({
        data: { ...input, companyId },
      });
    } catch (error) {
      if (isUniqueViolation(error)) {
        throw new ActionError(
          `A portfolio named "${input.name}" already exists.`,
        );
      }
      throw error;
    }
    await writeAuditLog({
      companyId,
      actorId: ctx.user.id,
      action: "portfolio.create",
      entityType: "Portfolio",
      entityId: portfolio.id,
      after: { name: portfolio.name },
    });
    revalidatePath("/properties");
    return { id: portfolio.id };
  },
});

export const updatePortfolio = createCompanyAction({
  schema: updatePortfolioSchema,
  permission: "property:update",
  handler: async ({ id, ...data }, { ctx, db, companyId }) => {
    const before = await db.portfolio.findUnique({ where: { id } });
    if (!before) throw new ActionError("Portfolio not found.");
    let portfolio;
    try {
      portfolio = await db.portfolio.update({ where: { id }, data });
    } catch (error) {
      if (isUniqueViolation(error)) {
        throw new ActionError(
          `A portfolio named "${data.name}" already exists.`,
        );
      }
      throw error;
    }
    await writeAuditLog({
      companyId,
      actorId: ctx.user.id,
      action: "portfolio.update",
      entityType: "Portfolio",
      entityId: id,
      before: { name: before.name },
      after: { name: portfolio.name },
    });
    revalidatePath("/properties");
    return { id };
  },
});

export const deletePortfolio = createCompanyAction({
  schema: deletePortfolioSchema,
  permission: "property:delete",
  handler: async ({ id }, { ctx, db, companyId }) => {
    const portfolio = await db.portfolio.findUnique({
      where: { id },
      include: { _count: { select: { buildings: true } } },
    });
    if (!portfolio) throw new ActionError("Portfolio not found.");
    if (portfolio._count.buildings > 0) {
      throw new ActionError(
        `Move ${portfolio._count.buildings} building(s) out of this portfolio first.`,
      );
    }
    await db.portfolio.delete({ where: { id } });
    await writeAuditLog({
      companyId,
      actorId: ctx.user.id,
      action: "portfolio.delete",
      entityType: "Portfolio",
      entityId: id,
      before: { name: portfolio.name },
    });
    revalidatePath("/properties");
    return { id };
  },
});

// ---------------------------------------------------------------
// Buildings
// ---------------------------------------------------------------

async function assertBuildingRefs(
  db: TenantDb,
  companyId: string,
  input: {
    portfolioId: string | null;
    branchId: string | null;
    ownerId: string | null;
    agentId: string | null;
  },
) {
  if (input.portfolioId) {
    const portfolio = await db.portfolio.findUnique({
      where: { id: input.portfolioId },
      select: { id: true },
    });
    if (!portfolio) throw new ActionError("Portfolio not found.");
  }
  if (input.branchId) {
    const branch = await db.branch.findUnique({
      where: { id: input.branchId },
      select: { id: true },
    });
    if (!branch) throw new ActionError("Branch not found.");
  }
  await assertPeople(db, companyId, input.ownerId, input.agentId);
}

export const createBuilding = createCompanyAction({
  schema: createBuildingSchema,
  permission: "property:create",
  handler: async (input, { ctx, db, companyId }) => {
    await assertBuildingRefs(db, companyId, input);
    const building = await db.building.create({
      data: { ...input, companyId },
    });
    await writeAuditLog({
      companyId,
      actorId: ctx.user.id,
      action: "building.create",
      entityType: "Building",
      entityId: building.id,
      after: { name: building.name, city: building.city },
    });
    revalidatePath("/properties");
    return { id: building.id };
  },
});

export const updateBuilding = createCompanyAction({
  schema: updateBuildingSchema,
  permission: "property:update",
  handler: async ({ id, ...data }, { ctx, db, companyId }) => {
    const before = await db.building.findUnique({ where: { id } });
    if (!before) throw new ActionError("Building not found.");
    await assertBuildingRefs(db, companyId, data);
    const building = await db.building.update({ where: { id }, data });
    await writeAuditLog({
      companyId,
      actorId: ctx.user.id,
      action: "building.update",
      entityType: "Building",
      entityId: id,
      before: { name: before.name, city: before.city },
      after: { name: building.name, city: building.city },
    });
    revalidatePath("/properties");
    revalidatePath(`/properties/${id}`);
    return { id };
  },
});

export const deleteBuilding = createCompanyAction({
  schema: deleteBuildingSchema,
  permission: "property:delete",
  handler: async ({ id }, { ctx, db, companyId }) => {
    const building = await db.building.findUnique({
      where: { id },
      include: { _count: { select: { units: true } } },
    });
    if (!building) throw new ActionError("Building not found.");
    if (building._count.units > 0) {
      throw new ActionError(
        `Delete or move the ${building._count.units} unit(s) in this building first.`,
      );
    }
    await db.building.delete({ where: { id } });
    await writeAuditLog({
      companyId,
      actorId: ctx.user.id,
      action: "building.delete",
      entityType: "Building",
      entityId: id,
      before: { name: building.name },
    });
    revalidatePath("/properties");
    return { id };
  },
});

// ---------------------------------------------------------------
// Floors
// ---------------------------------------------------------------

export const addFloors = createCompanyAction({
  schema: addFloorsSchema,
  permission: "property:update",
  handler: async (input, { ctx, db, companyId }) => {
    const building = await db.building.findUnique({
      where: { id: input.buildingId },
      select: { id: true, name: true },
    });
    if (!building) throw new ActionError("Building not found.");

    const existing = await db.floor.findMany({
      where: { buildingId: building.id },
      select: { number: true },
    });
    const taken = new Set(existing.map((f) => f.number));
    const numbers: number[] = [];
    for (let n = input.from; n <= input.to; n++) {
      if (!taken.has(n)) numbers.push(n);
    }
    if (numbers.length === 0) {
      throw new ActionError("All floors in that range already exist.");
    }
    await db.floor.createMany({
      data: numbers.map((number) => ({
        companyId,
        buildingId: building.id,
        number,
        name: number === 0 ? "Ground" : null,
      })),
    });
    await writeAuditLog({
      companyId,
      actorId: ctx.user.id,
      action: "floor.create",
      entityType: "Building",
      entityId: building.id,
      after: { building: building.name, floors: numbers },
    });
    revalidatePath(`/properties/${building.id}`);
    return { created: numbers.length };
  },
});

export const deleteFloor = createCompanyAction({
  schema: deleteFloorSchema,
  permission: "property:update",
  handler: async ({ id }, { ctx, db, companyId }) => {
    const floor = await db.floor.findUnique({
      where: { id },
      include: { _count: { select: { units: true } } },
    });
    if (!floor) throw new ActionError("Floor not found.");
    if (floor._count.units > 0) {
      throw new ActionError(
        `Move the ${floor._count.units} unit(s) off this floor first.`,
      );
    }
    await db.floor.delete({ where: { id } });
    await writeAuditLog({
      companyId,
      actorId: ctx.user.id,
      action: "floor.delete",
      entityType: "Floor",
      entityId: id,
      before: { number: floor.number },
    });
    revalidatePath(`/properties/${floor.buildingId}`);
    return { id };
  },
});

// ---------------------------------------------------------------
// Units
// ---------------------------------------------------------------

async function assertUnitRefs(
  db: TenantDb,
  companyId: string,
  input: {
    buildingId: string;
    floorId: string | null;
    ownerId: string | null;
    agentId: string | null;
  },
) {
  const building = await db.building.findUnique({
    where: { id: input.buildingId },
    select: { id: true },
  });
  if (!building) throw new ActionError("Building not found.");
  if (input.floorId) {
    const floor = await db.floor.findUnique({
      where: { id: input.floorId },
      select: { buildingId: true },
    });
    if (!floor || floor.buildingId !== input.buildingId) {
      throw new ActionError("Floor does not belong to this building.");
    }
  }
  await assertPeople(db, companyId, input.ownerId, input.agentId);
}

export const createUnit = createCompanyAction({
  schema: createUnitSchema,
  permission: "unit:create",
  handler: async (input, { ctx, db, companyId }) => {
    await assertUnitRefs(db, companyId, input);
    let unit;
    try {
      unit = await db.unit.create({ data: { ...input, companyId } });
    } catch (error) {
      if (isUniqueViolation(error)) {
        throw new ActionError(
          `Unit "${input.unitNumber}" already exists in this building.`,
        );
      }
      throw error;
    }
    await writeAuditLog({
      companyId,
      actorId: ctx.user.id,
      action: "unit.create",
      entityType: "Unit",
      entityId: unit.id,
      after: { unitNumber: unit.unitNumber, type: unit.type },
    });
    revalidatePath(`/properties/${input.buildingId}`);
    return { id: unit.id };
  },
});

export const updateUnit = createCompanyAction({
  schema: updateUnitSchema,
  permission: "unit:update",
  handler: async ({ id, ...data }, { ctx, db, companyId }) => {
    const before = await db.unit.findUnique({ where: { id } });
    if (!before) throw new ActionError("Unit not found.");
    if (before.buildingId !== data.buildingId) {
      throw new ActionError("Units cannot be moved between buildings.");
    }
    await assertUnitRefs(db, companyId, data);
    let unit;
    try {
      unit = await db.unit.update({ where: { id }, data });
    } catch (error) {
      if (isUniqueViolation(error)) {
        throw new ActionError(
          `Unit "${data.unitNumber}" already exists in this building.`,
        );
      }
      throw error;
    }
    await writeAuditLog({
      companyId,
      actorId: ctx.user.id,
      action: "unit.update",
      entityType: "Unit",
      entityId: id,
      before: { unitNumber: before.unitNumber, status: before.status },
      after: { unitNumber: unit.unitNumber, status: unit.status },
    });
    revalidatePath(`/properties/${unit.buildingId}`);
    return { id };
  },
});

export const setUnitStatus = createCompanyAction({
  schema: setUnitStatusSchema,
  permission: "unit:update",
  handler: async (input, { ctx, db, companyId }) => {
    const unit = await db.unit.findUnique({ where: { id: input.id } });
    if (!unit) throw new ActionError("Unit not found.");
    if (unit.status === input.status) return { id: unit.id };
    await db.unit.update({
      where: { id: unit.id },
      data: { status: input.status },
    });
    await writeAuditLog({
      companyId,
      actorId: ctx.user.id,
      action: "unit.status_change",
      entityType: "Unit",
      entityId: unit.id,
      before: { status: unit.status },
      after: { status: input.status },
    });
    revalidatePath(`/properties/${unit.buildingId}`);
    return { id: unit.id };
  },
});

export const publishUnit = createCompanyAction({
  schema: publishUnitSchema,
  permission: "unit:publish",
  handler: async ({ id }, { ctx, db, companyId }) => {
    const unit = await db.unit.findUnique({
      where: { id },
      include: { building: { select: { name: true, city: true } } },
    });
    if (!unit) throw new ActionError("Unit not found.");
    const slug =
      unit.slug ??
      (await uniqueUnitSlug(
        `${unit.building.name} ${unit.unitNumber} ${unit.type}`,
      ));
    await db.unit.update({
      where: { id: unit.id },
      data: { isPublished: true, publishedAt: new Date(), slug },
    });
    await writeAuditLog({
      companyId,
      actorId: ctx.user.id,
      action: "unit.publish",
      entityType: "Unit",
      entityId: unit.id,
      after: { slug },
    });
    revalidatePath(`/properties/${unit.buildingId}`);
    revalidatePath("/pproperties");
    revalidatePath(`/pproperties/${slug}`);
    return { id: unit.id, slug };
  },
});

export const unpublishUnit = createCompanyAction({
  schema: unpublishUnitSchema,
  permission: "unit:publish",
  handler: async ({ id }, { ctx, db, companyId }) => {
    const unit = await db.unit.findUnique({ where: { id } });
    if (!unit) throw new ActionError("Unit not found.");
    await db.unit.update({
      where: { id: unit.id },
      data: { isPublished: false },
    });
    await writeAuditLog({
      companyId,
      actorId: ctx.user.id,
      action: "unit.unpublish",
      entityType: "Unit",
      entityId: unit.id,
    });
    revalidatePath(`/properties/${unit.buildingId}`);
    revalidatePath("/pproperties");
    if (unit.slug) revalidatePath(`/pproperties/${unit.slug}`);
    return { id: unit.id };
  },
});

export const setUnitFeatured = createCompanyAction({
  schema: setUnitFeaturedSchema,
  permission: "unit:publish",
  handler: async ({ id, featured }, { ctx, db, companyId }) => {
    const unit = await db.unit.findUnique({ where: { id } });
    if (!unit) throw new ActionError("Unit not found.");
    await db.unit.update({ where: { id: unit.id }, data: { featured } });
    await writeAuditLog({
      companyId,
      actorId: ctx.user.id,
      action: "unit.featured_change",
      entityType: "Unit",
      entityId: unit.id,
      after: { featured },
    });
    revalidatePath(`/properties/${unit.buildingId}`);
    revalidatePath("/pproperties");
    return { id: unit.id };
  },
});

export const deleteUnit = createCompanyAction({
  schema: deleteUnitSchema,
  permission: "unit:delete",
  handler: async ({ id }, { ctx, db, companyId }) => {
    const unit = await db.unit.findUnique({ where: { id } });
    if (!unit) throw new ActionError("Unit not found.");
    await db.unit.delete({ where: { id } });
    await writeAuditLog({
      companyId,
      actorId: ctx.user.id,
      action: "unit.delete",
      entityType: "Unit",
      entityId: id,
      before: { unitNumber: unit.unitNumber },
    });
    revalidatePath(`/properties/${unit.buildingId}`);
    return { id };
  },
});

export const markInquiryResponded = createCompanyAction({
  schema: markInquiryRespondedSchema,
  permission: "inquiry:update",
  handler: async ({ id }, { ctx, db, companyId }) => {
    const inquiry = await db.propertyInquiry.findUnique({ where: { id } });
    if (!inquiry) throw new ActionError("Inquiry not found.");
    await db.propertyInquiry.update({
      where: { id },
      data: { respondedAt: new Date() },
    });
    await writeAuditLog({
      companyId,
      actorId: ctx.user.id,
      action: "inquiry.responded",
      entityType: "PropertyInquiry",
      entityId: id,
    });
    revalidatePath(`/properties/${inquiry.unitId}`);
    return { id };
  },
});
