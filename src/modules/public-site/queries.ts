import "server-only";

import { prisma } from "@/lib/db";
import type { Prisma } from "@/generated/prisma/client";
import type {
  PublicPropertyCard,
  PublicPropertyDetail,
  PublicPropertyFilters,
} from "@/modules/public-site/types";

/**
 * Public listing site — no session exists here, so this reads raw `prisma`
 * directly (never `tenantDb`) and is intentionally NOT company-scoped: it
 * aggregates `isPublished: true` units across every company on the platform,
 * the same way any consumer real-estate portal aggregates listings from many
 * agencies. Every query below filters to `isPublished: true` explicitly.
 */

export const PAGE_SIZE = 12;

const cardSelect = {
  id: true,
  slug: true,
  unitNumber: true,
  type: true,
  bedrooms: true,
  bathrooms: true,
  sizeSqm: true,
  listingType: true,
  rentPrice: true,
  salePrice: true,
  featured: true,
  publishedAt: true,
  building: { select: { name: true, city: true, address: true } },
  company: { select: { currency: true } },
} satisfies Prisma.UnitSelect;

type CardRow = Prisma.UnitGetPayload<{ select: typeof cardSelect }>;

function buildWhere(filters: PublicPropertyFilters): Prisma.UnitWhereInput {
  const and: Prisma.UnitWhereInput[] = [{ isPublished: true }];

  if (filters.city) {
    and.push({ building: { city: { equals: filters.city, mode: "insensitive" } } });
  }
  if (filters.type) and.push({ type: filters.type as never });
  if (filters.listingType) and.push({ listingType: filters.listingType as never });
  if (filters.bedrooms !== undefined) {
    and.push({ bedrooms: { gte: filters.bedrooms } });
  }
  if (filters.bathrooms !== undefined) {
    and.push({ bathrooms: { gte: filters.bathrooms } });
  }
  if (filters.minPrice !== undefined || filters.maxPrice !== undefined) {
    // Note: price range is compared across companies with different
    // currencies as raw numbers (no FX conversion) — an accepted MVP
    // simplification, same as any single-currency filter would assume.
    const range: Prisma.DecimalFilter = {};
    if (filters.minPrice !== undefined) range.gte = filters.minPrice;
    if (filters.maxPrice !== undefined) range.lte = filters.maxPrice;
    if (filters.listingType === "RENT") and.push({ rentPrice: range });
    else if (filters.listingType === "SALE") and.push({ salePrice: range });
    else and.push({ OR: [{ rentPrice: range }, { salePrice: range }] });
  }
  if (filters.q) {
    and.push({
      OR: [
        { unitNumber: { contains: filters.q, mode: "insensitive" } },
        { description: { contains: filters.q, mode: "insensitive" } },
        { building: { name: { contains: filters.q, mode: "insensitive" } } },
        { building: { city: { contains: filters.q, mode: "insensitive" } } },
      ],
    });
  }

  return { AND: and };
}

type PhotoInfo = { cover: string | null; count: number };

async function photoInfo(unitIds: string[]): Promise<Map<string, PhotoInfo>> {
  if (unitIds.length === 0) return new Map();
  const docs = await prisma.document.findMany({
    where: { linkedType: "UNIT", category: "PHOTO", linkedId: { in: unitIds } },
    select: { linkedId: true, fileUrl: true },
    orderBy: { createdAt: "asc" },
  });
  const map = new Map<string, PhotoInfo>();
  for (const doc of docs) {
    if (!doc.linkedId) continue;
    const existing = map.get(doc.linkedId);
    if (existing) existing.count += 1;
    else map.set(doc.linkedId, { cover: doc.fileUrl, count: 1 });
  }
  return map;
}

function toCard(unit: CardRow, photos: PhotoInfo | undefined): PublicPropertyCard {
  return {
    id: unit.id,
    slug: unit.slug ?? "",
    unitNumber: unit.unitNumber,
    type: unit.type,
    bedrooms: unit.bedrooms,
    bathrooms: unit.bathrooms,
    sizeSqm: unit.sizeSqm ? Number(unit.sizeSqm) : null,
    listingType: unit.listingType,
    rentPrice: unit.rentPrice ? Number(unit.rentPrice) : null,
    salePrice: unit.salePrice ? Number(unit.salePrice) : null,
    currency: unit.company.currency,
    city: unit.building.city,
    address: unit.building.address,
    buildingName: unit.building.name,
    coverImage: photos?.cover ?? null,
    photoCount: photos?.count ?? 0,
    featured: unit.featured,
    publishedAt: unit.publishedAt ? unit.publishedAt.toISOString() : null,
  };
}

export async function getPublishedProperties(
  filters: PublicPropertyFilters,
): Promise<{ properties: PublicPropertyCard[]; total: number }> {
  const where = buildWhere(filters);
  const page = Math.max(filters.page ?? 1, 1);

  const [rows, total] = await Promise.all([
    prisma.unit.findMany({
      where,
      select: cardSelect,
      orderBy: [{ featured: "desc" }, { publishedAt: "desc" }],
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
    prisma.unit.count({ where }),
  ]);

  const photos = await photoInfo(rows.map((r) => r.id));
  return {
    properties: rows.map((r) => toCard(r, photos.get(r.id))),
    total,
  };
}

export async function getFeaturedProperties(
  limit = 6,
): Promise<PublicPropertyCard[]> {
  // Featured units surface first when any exist, but this is used for the
  // homepage's "latest properties" showcase (and hero background photos),
  // so it must not be limited to only featured:true — otherwise a company
  // that publishes real units without ever toggling "Featured" would never
  // see their own listings there.
  const rows = await prisma.unit.findMany({
    where: { isPublished: true },
    select: cardSelect,
    orderBy: [{ featured: "desc" }, { publishedAt: "desc" }],
    take: limit,
  });
  const photos = await photoInfo(rows.map((r) => r.id));
  return rows.map((r) => toCard(r, photos.get(r.id)));
}

export async function getPropertyBySlug(
  slug: string,
): Promise<PublicPropertyDetail | null> {
  const unit = await prisma.unit.findFirst({
    where: { slug, isPublished: true },
    include: {
      building: {
        select: {
          name: true,
          city: true,
          address: true,
          country: true,
          latitude: true,
          longitude: true,
          yearBuilt: true,
        },
      },
      company: { select: { name: true, currency: true } },
      agent: { select: { name: true } },
    },
  });
  if (!unit) return null;

  const images = await prisma.document.findMany({
    where: { linkedType: "UNIT", category: "PHOTO", linkedId: unit.id },
    select: { fileUrl: true },
    orderBy: { createdAt: "asc" },
  });

  return {
    id: unit.id,
    slug: unit.slug ?? "",
    unitNumber: unit.unitNumber,
    type: unit.type,
    bedrooms: unit.bedrooms,
    bathrooms: unit.bathrooms,
    sizeSqm: unit.sizeSqm ? Number(unit.sizeSqm) : null,
    listingType: unit.listingType,
    rentPrice: unit.rentPrice ? Number(unit.rentPrice) : null,
    salePrice: unit.salePrice ? Number(unit.salePrice) : null,
    currency: unit.company.currency,
    city: unit.building.city,
    address: unit.building.address,
    buildingName: unit.building.name,
    coverImage: images[0]?.fileUrl ?? null,
    photoCount: images.length,
    featured: unit.featured,
    furnishing: unit.furnishing,
    amenities: unit.amenities,
    description: unit.description,
    country: unit.building.country,
    latitude: unit.building.latitude ? Number(unit.building.latitude) : null,
    longitude: unit.building.longitude ? Number(unit.building.longitude) : null,
    yearBuilt: unit.building.yearBuilt,
    companyName: unit.company.name,
    agentName: unit.agent?.name ?? null,
    images: images.map((i) => i.fileUrl),
    publishedAt: unit.publishedAt ? unit.publishedAt.toISOString() : null,
  };
}

export async function getRelatedProperties(
  unit: Pick<PublicPropertyDetail, "id" | "city" | "type">,
  limit = 4,
): Promise<PublicPropertyCard[]> {
  const rows = await prisma.unit.findMany({
    where: {
      isPublished: true,
      id: { not: unit.id },
      type: unit.type as never,
      ...(unit.city ? { building: { city: unit.city } } : {}),
    },
    select: cardSelect,
    orderBy: { publishedAt: "desc" },
    take: limit,
  });
  const photos = await photoInfo(rows.map((r) => r.id));
  return rows.map((r) => toCard(r, photos.get(r.id)));
}

export type PlatformStats = {
  companies: number;
  managedUnits: number;
  publishedUnits: number;
  cityCount: number;
};

export async function getPlatformStats(): Promise<PlatformStats> {
  const [companies, managedUnits, publishedUnits, cities] = await Promise.all([
    prisma.company.count({ where: { status: "ACTIVE" } }),
    prisma.unit.count(),
    prisma.unit.count({ where: { isPublished: true } }),
    getListingCities(),
  ]);
  return { companies, managedUnits, publishedUnits, cityCount: cities.length };
}

export async function getListingCities(): Promise<string[]> {
  const rows = await prisma.building.findMany({
    where: { units: { some: { isPublished: true } }, city: { not: null } },
    select: { city: true },
    distinct: ["city"],
  });
  return rows.map((r) => r.city!).sort();
}

export type CategoryCount = { type: string; count: number };

export async function getCategoryCounts(): Promise<CategoryCount[]> {
  const rows = await prisma.unit.groupBy({
    by: ["type"],
    where: { isPublished: true },
    _count: true,
  });
  return rows
    .map((r) => ({ type: r.type, count: r._count }))
    .sort((a, b) => b.count - a.count);
}

export async function getRecentProperties(
  limit = 8,
  excludeIds: string[] = [],
): Promise<PublicPropertyCard[]> {
  const rows = await prisma.unit.findMany({
    where: {
      isPublished: true,
      ...(excludeIds.length ? { id: { notIn: excludeIds } } : {}),
    },
    select: cardSelect,
    orderBy: { publishedAt: "desc" },
    take: limit,
  });
  const photos = await photoInfo(rows.map((r) => r.id));
  return rows.map((r) => toCard(r, photos.get(r.id)));
}

export type TopAgent = {
  id: string;
  name: string;
  image: string | null;
  companyName: string;
  listingCount: number;
};

export async function getTopAgents(limit = 4): Promise<TopAgent[]> {
  const grouped = await prisma.unit.groupBy({
    by: ["agentId"],
    where: { isPublished: true, agentId: { not: null } },
    _count: true,
    orderBy: { _count: { agentId: "desc" } },
    take: limit,
  });
  if (grouped.length === 0) return [];

  const agentIds = grouped.map((g) => g.agentId!);
  const [users, representativeUnits] = await Promise.all([
    prisma.user.findMany({
      where: { id: { in: agentIds } },
      select: { id: true, name: true, image: true },
    }),
    prisma.unit.findMany({
      where: { isPublished: true, agentId: { in: agentIds } },
      select: { agentId: true, company: { select: { name: true } } },
      distinct: ["agentId"],
    }),
  ]);
  const userById = new Map(users.map((u) => [u.id, u]));
  const companyByAgent = new Map(
    representativeUnits.map((u) => [u.agentId!, u.company.name]),
  );

  return grouped
    .map((g) => {
      const user = userById.get(g.agentId!);
      if (!user) return null;
      return {
        id: user.id,
        name: user.name,
        image: user.image,
        companyName: companyByAgent.get(g.agentId!) ?? "",
        listingCount: g._count,
      };
    })
    .filter((a): a is TopAgent => a !== null);
}

export type LocationCount = { city: string; count: number };

export async function getLocationCounts(limit = 8): Promise<LocationCount[]> {
  const rows = await prisma.unit.findMany({
    where: { isPublished: true, building: { city: { not: null } } },
    select: { building: { select: { city: true } } },
  });
  const counts = new Map<string, number>();
  for (const row of rows) {
    const city = row.building.city!;
    counts.set(city, (counts.get(city) ?? 0) + 1);
  }
  return [...counts.entries()]
    .map(([city, count]) => ({ city, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, limit);
}
