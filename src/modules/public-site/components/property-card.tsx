import { ArrowUpRight, Bath, Bed, Camera, Heart, MapPin, Ruler } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { formatMoney } from "@/lib/format";
import type { PublicPropertyCard } from "@/modules/public-site/types";

const NEW_LISTING_DAYS = 14;

function enumLabel(value: string): string {
  return value
    .split("_")
    .map((part) => part.charAt(0) + part.slice(1).toLowerCase())
    .join(" ");
}

function listingTypeLabel(listingType: string): string {
  if (listingType === "SALE") return "For Sale";
  if (listingType === "RENT") return "For Rent";
  return enumLabel(listingType);
}

function isRecentlyPublished(publishedAt: string | null): boolean {
  if (!publishedAt) return false;
  const days = (Date.now() - new Date(publishedAt).getTime()) / (1000 * 60 * 60 * 24);
  return days <= NEW_LISTING_DAYS;
}

function priceLabel(property: PublicPropertyCard): { amount: string; suffix: string } {
  if (property.rentPrice !== null) {
    return { amount: formatMoney(property.rentPrice, property.currency), suffix: "/yr" };
  }
  if (property.salePrice !== null) {
    return { amount: formatMoney(property.salePrice, property.currency), suffix: "" };
  }
  return { amount: "Price on request", suffix: "" };
}

export function PropertyCard({
  property,
}: {
  property: PublicPropertyCard;
}) {
  const href = property.slug ? `/pproperties/${property.slug}` : "/pproperties";
  const price = priceLabel(property);
  const isNew = isRecentlyPublished(property.publishedAt);
  const addressLine = [property.address, property.city].filter(Boolean).join(", ");

  return (
    <Link href={href} className="group block">
      <Card className="overflow-hidden py-0 shadow-sm transition-all group-hover:-translate-y-0.5 group-hover:border-primary/50 group-hover:shadow-md">
        <div className="relative aspect-4/3 w-full overflow-hidden bg-muted">
          {property.coverImage ? (
            <Image
              src={property.coverImage}
              alt={`${property.buildingName} — unit ${property.unitNumber}`}
              fill
              sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
              className="object-cover transition-transform duration-300 group-hover:scale-105"
            />
          ) : (
            <div className="flex size-full items-center justify-center text-sm text-muted-foreground">
              No photo yet
            </div>
          )}
          <div className="absolute top-3 left-3 flex gap-1.5">
            <Badge variant="secondary">{listingTypeLabel(property.listingType)}</Badge>
            {isNew ? (
              <Badge>New</Badge>
            ) : property.featured ? (
              <Badge>Featured</Badge>
            ) : null}
          </div>
          {property.photoCount > 0 && (
            <Badge variant="secondary" className="absolute top-3 right-3 gap-1">
              <Camera className="size-3" />
              {property.photoCount}
            </Badge>
          )}
        </div>
        <CardContent className="space-y-2 pb-5">
          <p className="truncate text-base font-semibold">{property.buildingName}</p>
          {addressLine && (
            <p className="flex items-center gap-1 text-xs text-muted-foreground">
              <MapPin className="size-3 shrink-0" />
              <span className="truncate">{addressLine}</span>
            </p>
          )}
          <div className="flex items-center gap-3 text-xs text-muted-foreground">
            {property.sizeSqm !== null && (
              <span className="flex items-center gap-1">
                <Ruler className="size-3.5" />
                {property.sizeSqm} m²
              </span>
            )}
            <span className="flex items-center gap-1">
              <Bed className="size-3.5" />
              {property.bedrooms} Beds
            </span>
            <span className="flex items-center gap-1">
              <Bath className="size-3.5" />
              {property.bathrooms} Baths
            </span>
          </div>
          <div className="flex items-center justify-between border-t pt-3">
            <p className="text-lg font-semibold">
              {price.amount}
              {price.suffix && <span className="text-sm font-normal text-muted-foreground">{price.suffix}</span>}
            </p>
            <div className="flex items-center gap-2">
              <span
                aria-hidden="true"
                className="flex size-8 items-center justify-center rounded-full bg-primary/10 text-primary transition-colors group-hover:bg-primary/20"
              >
                <Heart className="size-3.5" />
              </span>
              <span
                aria-hidden="true"
                className="flex size-8 items-center justify-center rounded-full bg-primary/10 text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground"
              >
                <ArrowUpRight className="size-3.5" />
              </span>
            </div>
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}
