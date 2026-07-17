/** Serializable DTOs for the public (unauthenticated) property listing site. */

export type PublicPropertyCard = {
  id: string;
  slug: string;
  unitNumber: string;
  type: string;
  bedrooms: number;
  bathrooms: number;
  sizeSqm: number | null;
  listingType: string;
  rentPrice: number | null;
  salePrice: number | null;
  currency: string;
  city: string | null;
  address: string | null;
  buildingName: string;
  coverImage: string | null;
  photoCount: number;
  featured: boolean;
  publishedAt: string | null;
};

export type PublicPropertyDetail = PublicPropertyCard & {
  furnishing: string;
  amenities: string[];
  description: string | null;
  country: string | null;
  latitude: number | null;
  longitude: number | null;
  yearBuilt: number | null;
  companyName: string;
  agentName: string | null;
  images: string[];
};

export type PublicPropertyFilters = {
  q?: string;
  city?: string;
  type?: string;
  listingType?: string;
  minPrice?: number;
  maxPrice?: number;
  bedrooms?: number;
  bathrooms?: number;
  page?: number;
};
