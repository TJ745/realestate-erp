import { Home } from "lucide-react";
import Link from "next/link";

import { EmptyState } from "@/components/ui/empty-state";
import { Reveal } from "@/components/marketing/reveal";
import { PropertyCarousel } from "@/modules/public-site/components/property-carousel";
import type { PublicPropertyCard } from "@/modules/public-site/types";

export function FeaturedPropertiesSection({
  properties,
}: {
  properties: PublicPropertyCard[];
}) {
  return (
    <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
      <Reveal>
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-sm font-semibold text-primary">Our properties</p>
          <h2 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
            Discover our latest properties
          </h2>
        </div>
      </Reveal>
      <Reveal delay={80}>
        <div className="mt-10">
          {properties.length > 0 ? (
            <PropertyCarousel properties={properties} />
          ) : (
            <EmptyState
              icon={Home}
              title="Not available"
              description="Please add a property and publish it to show it here."
            />
          )}
        </div>
      </Reveal>
      <Reveal delay={120}>
        <div className="mt-6 text-center">
          <Link href="/pproperties" className="text-sm font-medium text-primary hover:underline">
            Browse all listings →
          </Link>
        </div>
      </Reveal>
    </section>
  );
}
