import { Reveal } from "@/components/marketing/reveal";
import { getRecentProperties } from "@/modules/public-site/queries";
import { PropertyCarousel } from "@/modules/public-site/components/property-carousel";
import { SAMPLE_PROPERTIES } from "@/modules/public-site/sample-data";

export async function RecommendedPropertiesSection({
  excludeIds = [],
}: {
  excludeIds?: string[];
}) {
  const real = await getRecentProperties(8, excludeIds);
  const properties = real.length > 0 ? real : [...SAMPLE_PROPERTIES].reverse();

  return (
    <section className="border-t border-border/60 bg-muted/20">
      <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <Reveal>
          <h2 className="text-3xl font-bold tracking-tight">
            Recently published
          </h2>
          <p className="mt-2 text-muted-foreground">
            The newest listings added to the platform.
          </p>
        </Reveal>
        <Reveal delay={80}>
          <div className="mt-8">
            <PropertyCarousel properties={properties} />
          </div>
        </Reveal>
      </div>
    </section>
  );
}
