import type { UnitStatusValue } from "@/modules/properties/schemas";

/** Serializable DTOs passed from property pages into client components. */

export type PortfolioOption = {
  id: string;
  name: string;
  buildingCount: number;
};

export type BuildingListRow = {
  id: string;
  name: string;
  code: string | null;
  portfolioName: string | null;
  city: string | null;
  address: string | null;
  agentName: string | null;
  unitCount: number;
  availableUnits: number;
  occupiedUnits: number;
};

export type BuildingDetailDto = {
  id: string;
  name: string;
  code: string | null;
  portfolioId: string | null;
  branchId: string | null;
  address: string | null;
  city: string | null;
  country: string | null;
  latitude: number | null;
  longitude: number | null;
  yearBuilt: number | null;
  amenities: string[];
  description: string | null;
  ownerId: string | null;
  agentId: string | null;
};

export type FloorDto = {
  id: string;
  number: number;
  name: string | null;
  unitCount: number;
};

export type UnitRow = {
  id: string;
  buildingId: string;
  floorId: string | null;
  floorNumber: number | null;
  unitNumber: string;
  type: string;
  bedrooms: number;
  bathrooms: number;
  sizeSqm: number | null;
  furnishing: string;
  status: UnitStatusValue;
  listingType: string;
  rentPrice: number | null;
  salePrice: number | null;
  amenities: string[];
  description: string | null;
  ownerId: string | null;
  ownerName: string | null;
  agentId: string | null;
  agentName: string | null;
  isPublished: boolean;
  publishedAt: string | null;
  slug: string | null;
  featured: boolean;
};
