import { PropertyCard } from "@/modules/public-site/components/property-card";
import type { PublicPropertyCard } from "@/modules/public-site/types";

export function RelatedProperties({
  properties,
}: {
  properties: PublicPropertyCard[];
}) {
  if (properties.length === 0) return null;

  return (
    <section className="space-y-4">
      <h2 className="text-xl font-semibold">Similar properties</h2>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {properties.map((property) => (
          <PropertyCard key={property.id} property={property} />
        ))}
      </div>
    </section>
  );
}
