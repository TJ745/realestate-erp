import Link from "next/link";

import { Reveal } from "@/components/marketing/reveal";
import { PropertyCarousel } from "@/modules/public-site/components/property-carousel";
import { SAMPLE_PROPERTIES } from "@/modules/public-site/sample-data";
import type { PublicPropertyCard } from "@/modules/public-site/types";

export function FeaturedPropertiesSection({
  properties: real,
}: {
  properties: PublicPropertyCard[];
}) {
  const properties = real.length > 0 ? real : SAMPLE_PROPERTIES;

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
          <PropertyCarousel properties={properties} />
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
