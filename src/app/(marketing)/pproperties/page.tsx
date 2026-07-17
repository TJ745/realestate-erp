import type { Metadata } from "next";
import { SearchX } from "lucide-react";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { SectionHeading } from "@/components/marketing/section-heading";
import { SearchInput } from "@/components/search-input";
import { PropertyCard } from "@/modules/public-site/components/property-card";
import { PropertyFilters } from "@/modules/public-site/components/property-filters";
import {
  getListingCities,
  getPublishedProperties,
  PAGE_SIZE,
} from "@/modules/public-site/queries";

export const metadata: Metadata = {
  title: "Browse Properties",
  description:
    "Search published properties for sale and for rent, filtered by city, type, price, bedrooms, and bathrooms.",
};

type SearchParams = {
  q?: string;
  city?: string;
  type?: string;
  listingType?: string;
  minPrice?: string;
  maxPrice?: string;
  bedrooms?: string;
  bathrooms?: string;
  page?: string;
};

export default async function PublicPropertiesPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const params = await searchParams;
  const page = Math.max(Number(params.page ?? 1) || 1, 1);

  const filters = {
    q: params.q,
    city: params.city,
    type: params.type,
    listingType: params.listingType,
    minPrice: params.minPrice ? Number(params.minPrice) : undefined,
    maxPrice: params.maxPrice ? Number(params.maxPrice) : undefined,
    bedrooms: params.bedrooms ? Number(params.bedrooms) : undefined,
    bathrooms: params.bathrooms ? Number(params.bathrooms) : undefined,
    page,
  };

  const [{ properties, total }, cities] = await Promise.all([
    getPublishedProperties(filters),
    getListingCities(),
  ]);
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const baseQuery = {
    q: params.q,
    city: params.city,
    type: params.type,
    listingType: params.listingType,
    minPrice: params.minPrice,
    maxPrice: params.maxPrice,
    bedrooms: params.bedrooms,
    bathrooms: params.bathrooms,
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <SectionHeading
        as="h1"
        align="left"
        eyebrow="Properties"
        title="Browse properties"
        description={`${total.toLocaleString()} propert${total === 1 ? "y" : "ies"} listed right now.`}
      />

      <div className="mt-6 flex flex-col gap-3">
        <SearchInput placeholder="Search by keyword…" />
        <PropertyFilters cities={cities} />
      </div>

      {properties.length === 0 ? (
        <div className="mt-16 flex flex-col items-center gap-3 rounded-xl border border-dashed py-20 text-center">
          <SearchX className="size-10 text-muted-foreground" />
          <p className="font-medium">No properties match your filters</p>
          <p className="text-sm text-muted-foreground">
            Try widening your search or clearing a filter.
          </p>
          <Button variant="outline" size="sm" asChild>
            <Link href="/pproperties">Clear filters</Link>
          </Button>
        </div>
      ) : (
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {properties.map((property) => (
            <PropertyCard key={property.id} property={property} />
          ))}
        </div>
      )}

      {totalPages > 1 && (
        <div className="mt-8 flex items-center justify-end gap-2">
          <span className="text-sm text-muted-foreground">
            Page {page} of {totalPages}
          </span>
          {page > 1 ? (
            <Button variant="outline" size="sm" asChild>
              <Link
                href={{
                  pathname: "/pproperties",
                  query: { ...baseQuery, page: page - 1 },
                }}
              >
                Previous
              </Link>
            </Button>
          ) : (
            <Button variant="outline" size="sm" disabled>
              Previous
            </Button>
          )}
          {page < totalPages ? (
            <Button variant="outline" size="sm" asChild>
              <Link
                href={{
                  pathname: "/pproperties",
                  query: { ...baseQuery, page: page + 1 },
                }}
              >
                Next
              </Link>
            </Button>
          ) : (
            <Button variant="outline" size="sm" disabled>
              Next
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
