import type { Metadata } from "next";
import { Bath, Bed, Building2, MapPin, Ruler } from "lucide-react";
import { notFound } from "next/navigation";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { toEmbeddableMapUrl } from "@/lib/google-maps";
import { formatDate, formatMoney } from "@/lib/format";
import { InquiryForm } from "@/modules/public-site/components/inquiry-form";
import { PropertyGallery } from "@/modules/public-site/components/property-gallery";
import { RelatedProperties } from "@/modules/public-site/components/related-properties";
import {
  getPropertyBySlug,
  getRelatedProperties,
} from "@/modules/public-site/queries";

function enumLabel(value: string): string {
  return value
    .split("_")
    .map((part) => part.charAt(0) + part.slice(1).toLowerCase())
    .join(" ");
}

function priceLabel(
  property: Awaited<ReturnType<typeof getPropertyBySlug>>,
): string {
  if (!property) return "";
  if (property.rentPrice !== null) {
    return `${formatMoney(property.rentPrice, property.currency)}/yr`;
  }
  if (property.salePrice !== null) {
    return formatMoney(property.salePrice, property.currency);
  }
  return "Price on request";
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const property = await getPropertyBySlug(slug);
  if (!property) return { title: "Property not found" };

  const title = `${enumLabel(property.type)} for ${enumLabel(property.listingType)} in ${property.city ?? property.buildingName}`;
  const description =
    property.description?.slice(0, 155) ??
    `${property.bedrooms} bed, ${property.bathrooms} bath ${enumLabel(property.type).toLowerCase()} at ${property.buildingName}.`;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      images: property.coverImage ? [property.coverImage] : undefined,
    },
  };
}

export default async function PropertyDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const property = await getPropertyBySlug(slug);
  if (!property) notFound();

  const related = await getRelatedProperties(property);
  const embedUrl = property.mapUrl ? toEmbeddableMapUrl(property.mapUrl) : null;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "RealEstateListing",
    name: `${enumLabel(property.type)} — ${property.buildingName}`,
    description: property.description ?? undefined,
    image: property.images.length > 0 ? property.images : undefined,
    address: {
      "@type": "PostalAddress",
      addressLocality: property.city ?? undefined,
      addressCountry: property.country ?? undefined,
      streetAddress: property.address ?? undefined,
    },
    numberOfBedrooms: property.bedrooms,
    numberOfBathroomsTotal: property.bathrooms,
    floorSize: property.sizeSqm
      ? { "@type": "QuantitativeValue", value: property.sizeSqm, unitCode: "MTK" }
      : undefined,
    offers: {
      "@type": "Offer",
      price: property.rentPrice ?? property.salePrice ?? undefined,
      priceCurrency: property.currency,
    },
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <PropertyGallery
        images={property.images}
        alt={`${property.buildingName} — unit ${property.unitNumber}`}
      />

      <div className="mt-8 grid gap-8 lg:grid-cols-3">
        <div className="space-y-8 lg:col-span-2">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <Badge>{enumLabel(property.listingType)}</Badge>
              {property.featured && (
                <Badge variant="outline" className="border-amber-400/40 text-amber-400">
                  Featured
                </Badge>
              )}
            </div>
            <h1 className="mt-3 text-3xl font-bold tracking-tight">
              {enumLabel(property.type)} in {property.buildingName}
            </h1>
            {(property.address || property.city) && (
              <p className="mt-1 flex items-center gap-1 text-muted-foreground">
                <MapPin className="size-4" />
                {[property.address, property.city, property.country]
                  .filter(Boolean)
                  .join(", ")}
              </p>
            )}
            <p className="mt-4 text-2xl font-bold text-primary">
              {priceLabel(property)}
            </p>
          </div>

          <div className="flex flex-wrap gap-6 rounded-xl border bg-card p-5">
            <div className="flex items-center gap-2">
              <Bed className="size-5 text-muted-foreground" />
              <span>{property.bedrooms} Bedrooms</span>
            </div>
            <div className="flex items-center gap-2">
              <Bath className="size-5 text-muted-foreground" />
              <span>{property.bathrooms} Bathrooms</span>
            </div>
            {property.sizeSqm !== null && (
              <div className="flex items-center gap-2">
                <Ruler className="size-5 text-muted-foreground" />
                <span>{property.sizeSqm} m²</span>
              </div>
            )}
            <div className="flex items-center gap-2">
              <Building2 className="size-5 text-muted-foreground" />
              <span>{enumLabel(property.furnishing)}</span>
            </div>
          </div>

          {property.description && (
            <div>
              <h2 className="text-lg font-semibold">Description</h2>
              <p className="mt-2 whitespace-pre-wrap text-muted-foreground">
                {property.description}
              </p>
            </div>
          )}

          {property.amenities.length > 0 && (
            <div>
              <h2 className="text-lg font-semibold">Amenities</h2>
              <div className="mt-3 flex flex-wrap gap-2">
                {property.amenities.map((amenity) => (
                  <Badge key={amenity} variant="secondary">
                    {amenity}
                  </Badge>
                ))}
              </div>
            </div>
          )}

          <div>
            <h2 className="text-lg font-semibold">Property information</h2>
            <dl className="mt-3 grid grid-cols-2 gap-3 text-sm sm:grid-cols-3">
              {[
                ["Unit", property.unitNumber],
                ["Type", enumLabel(property.type)],
                ["Furnishing", enumLabel(property.furnishing)],
                ["Year built", property.yearBuilt?.toString() ?? null],
                ["Listed by", property.companyName],
                [
                  "Published",
                  property.publishedAt ? formatDate(property.publishedAt) : null,
                ],
              ]
                .filter(([, value]) => value)
                .map(([label, value]) => (
                  <div key={label as string}>
                    <dt className="text-muted-foreground">{label}</dt>
                    <dd className="font-medium">{value}</dd>
                  </div>
                ))}
            </dl>
          </div>

          {property.mapUrl && (
            <div>
              <h2 className="text-lg font-semibold">Location</h2>
              {embedUrl ? (
                <div className="mt-3 aspect-video w-full overflow-hidden rounded-xl border">
                  <iframe
                    title="Property location"
                    className="size-full"
                    loading="lazy"
                    src={embedUrl}
                  />
                </div>
              ) : (
                <a
                  href={property.mapUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-3 inline-flex items-center gap-1.5 text-sm text-primary underline underline-offset-2"
                >
                  View on Google Maps ↗
                </a>
              )}
            </div>
          )}
        </div>

        <div className="space-y-6">
          {property.agentName && (
            <Card>
              <CardContent className="pt-6">
                <p className="text-sm text-muted-foreground">Listing agent</p>
                <p className="mt-1 font-semibold">{property.agentName}</p>
                <p className="text-sm text-muted-foreground">
                  {property.companyName}
                </p>
              </CardContent>
            </Card>
          )}
          <InquiryForm unitId={property.id} agentName={property.agentName} />
        </div>
      </div>

      <div className="mt-16">
        <RelatedProperties properties={related} />
      </div>
    </div>
  );
}
