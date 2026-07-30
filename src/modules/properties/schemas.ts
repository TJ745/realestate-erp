import { z } from "zod";

// ---------------------------------------------------------------
// Portfolios
// ---------------------------------------------------------------

export const portfolioSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters").max(120),
  description: z
    .string()
    .max(500)
    .transform((v) => v || null),
});
export type PortfolioInput = z.input<typeof portfolioSchema>;

export const updatePortfolioSchema = portfolioSchema.extend({
  id: z.string().min(1),
});
export const deletePortfolioSchema = z.object({ id: z.string().min(1) });

// ---------------------------------------------------------------
// Buildings
// ---------------------------------------------------------------

const optionalId = z
  .string()
  .optional()
  .transform((v) => (v ? v : null));

const decimalString = (label: string) =>
  z
    .string()
    .optional()
    .transform((v) => (v ? Number(v) : null))
    .refine((v) => v === null || Number.isFinite(v), {
      message: `Enter a valid ${label}`,
    });

const buildingFields = {
  name: z.string().min(2, "Name must be at least 2 characters").max(160),
  code: z.string().max(24).transform((v) => v || null),
  portfolioId: optionalId,
  branchId: optionalId,
  address: z.string().max(255).transform((v) => v || null),
  city: z.string().max(120).transform((v) => v || null),
  country: z.string().max(80).transform((v) => v || null),
  mapUrl: z
    .string()
    .max(500)
    .optional()
    .transform((v) => (v ? v.trim() : null))
    .refine(
      (v) =>
        v === null ||
        /^https:\/\/(www\.)?(google\.[a-z.]+\/maps|maps\.app\.goo\.gl|goo\.gl\/maps)/i.test(
          v,
        ),
      { message: "Enter a valid Google Maps link" },
    ),
  yearBuilt: z
    .string()
    .optional()
    .transform((v) => (v ? Number.parseInt(v, 10) : null))
    .refine((v) => v === null || (v >= 1800 && v <= 2100), {
      message: "Enter a valid year",
    }),
  amenities: z
    .string()
    .transform((v) =>
      v
        .split(",")
        .map((a) => a.trim())
        .filter(Boolean)
        .slice(0, 30),
    ),
  description: z.string().max(2000).transform((v) => v || null),
  ownerId: optionalId,
  agentId: optionalId,
};

export const createBuildingSchema = z.object(buildingFields);
export type CreateBuildingInput = z.input<typeof createBuildingSchema>;

export const updateBuildingSchema = z.object({
  id: z.string().min(1),
  ...buildingFields,
});
export type UpdateBuildingInput = z.input<typeof updateBuildingSchema>;
export type UpdateBuildingOutput = z.output<typeof updateBuildingSchema>;

export const deleteBuildingSchema = z.object({ id: z.string().min(1) });

// ---------------------------------------------------------------
// Floors
// ---------------------------------------------------------------

export const addFloorsSchema = z
  .object({
    buildingId: z.string().min(1),
    from: z.coerce.number().int().min(-10).max(200),
    to: z.coerce.number().int().min(-10).max(200),
  })
  .refine((data) => data.to >= data.from, {
    message: "End floor must be ≥ start floor",
    path: ["to"],
  })
  .refine((data) => data.to - data.from < 100, {
    message: "Add at most 100 floors at once",
    path: ["to"],
  });
export type AddFloorsInput = z.input<typeof addFloorsSchema>;

export const deleteFloorSchema = z.object({ id: z.string().min(1) });

// ---------------------------------------------------------------
// Units
// ---------------------------------------------------------------

export const UNIT_TYPES = [
  "APARTMENT",
  "STUDIO",
  "VILLA",
  "TOWNHOUSE",
  "OFFICE",
  "RETAIL",
  "WAREHOUSE",
  "LAND",
  "PARKING",
  "OTHER",
] as const;

export const FURNISHING_LEVELS = [
  "UNFURNISHED",
  "SEMI_FURNISHED",
  "FURNISHED",
] as const;

export const UNIT_STATUSES = [
  "AVAILABLE",
  "RESERVED",
  "OCCUPIED",
  "MAINTENANCE",
  "OFFLINE",
] as const;
export type UnitStatusValue = (typeof UNIT_STATUSES)[number];

export const LISTING_TYPES = [
  "RENT",
  "SALE",
  "RENT_OR_SALE",
  "NOT_LISTED",
] as const;

const unitFields = {
  buildingId: z.string().min(1),
  floorId: optionalId,
  unitNumber: z.string().min(1, "Unit number is required").max(40),
  type: z.enum(UNIT_TYPES),
  bedrooms: z.coerce.number().int().min(0).max(50).default(0),
  bathrooms: z.coerce.number().int().min(0).max(50).default(0),
  sizeSqm: decimalString("size").refine((v) => v === null || v > 0, {
    message: "Size must be positive",
  }),
  furnishing: z.enum(FURNISHING_LEVELS),
  status: z.enum(UNIT_STATUSES),
  listingType: z.enum(LISTING_TYPES),
  rentPrice: decimalString("rent").refine((v) => v === null || v >= 0, {
    message: "Rent must be positive",
  }),
  salePrice: decimalString("price").refine((v) => v === null || v >= 0, {
    message: "Price must be positive",
  }),
  amenities: z
    .string()
    .transform((v) =>
      v
        .split(",")
        .map((a) => a.trim())
        .filter(Boolean)
        .slice(0, 30),
    ),
  description: z.string().max(2000).transform((v) => v || null),
  ownerId: optionalId,
  agentId: optionalId,
};

export const createUnitSchema = z.object(unitFields);
export type CreateUnitInput = z.input<typeof createUnitSchema>;

export const updateUnitSchema = z.object({
  id: z.string().min(1),
  ...unitFields,
});
export type UpdateUnitInput = z.input<typeof updateUnitSchema>;
export type UpdateUnitOutput = z.output<typeof updateUnitSchema>;

export const deleteUnitSchema = z.object({ id: z.string().min(1) });

export const setUnitStatusSchema = z.object({
  id: z.string().min(1),
  status: z.enum(UNIT_STATUSES),
});

// ---------------------------------------------------------------
// Publishing (public listing site)
// ---------------------------------------------------------------

export const publishUnitSchema = z.object({ id: z.string().min(1) });
export const unpublishUnitSchema = z.object({ id: z.string().min(1) });
export const setUnitFeaturedSchema = z.object({
  id: z.string().min(1),
  featured: z.boolean(),
});

// ---------------------------------------------------------------
// Public listing inquiries (staff side)
// ---------------------------------------------------------------

export const markInquiryRespondedSchema = z.object({ id: z.string().min(1) });
