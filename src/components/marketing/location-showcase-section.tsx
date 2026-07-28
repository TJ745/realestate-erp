import { MapPin } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

import { EmptyState } from "@/components/ui/empty-state";
import { Reveal } from "@/components/marketing/reveal";
import { getLocationCounts } from "@/modules/public-site/queries";

function locationImage(city: string): string {
  const seed = city.toLowerCase().replace(/\s+/g, "");
  return `https://picsum.photos/seed/erp-loc-${seed}/480/360`;
}

export async function LocationShowcaseSection() {
  const locations = await getLocationCounts(8);

  return (
    <section className="border-t border-border/60 bg-muted/20">
      <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <Reveal>
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="text-3xl font-bold tracking-tight">
              Explore by location
            </h2>
            <p className="mt-3 text-muted-foreground">
              Find properties in the cities you care about.
            </p>
          </div>
        </Reveal>
        {locations.length > 0 ? (
          <div className="mt-10 grid grid-cols-2 gap-4 sm:grid-cols-4">
            {locations.map((location, i) => (
              <Reveal key={location.city} delay={i * 50}>
                <Link
                  href={`/pproperties?city=${encodeURIComponent(location.city)}`}
                  className="group relative block aspect-4/3 overflow-hidden rounded-xl border shadow-sm transition-all hover:-translate-y-0.5 hover:border-primary/50 hover:shadow-md"
                >
                  <Image
                    src={locationImage(location.city)}
                    alt=""
                    fill
                    sizes="(max-width: 640px) 50vw, 25vw"
                    className="object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-linear-to-t from-black/70 via-black/10 to-transparent" />
                  <div className="absolute inset-x-0 bottom-0 flex flex-col items-center gap-1 p-4 text-center text-white">
                    <MapPin className="size-4" />
                    <p className="font-medium">{location.city}</p>
                    <p className="text-xs text-white/80">
                      {location.count} listing{location.count === 1 ? "" : "s"}
                    </p>
                  </div>
                </Link>
              </Reveal>
            ))}
          </div>
        ) : (
          <div className="mt-10">
            <EmptyState
              icon={MapPin}
              title="Not available"
              description="Please add a property and publish it to show it here."
            />
          </div>
        )}
      </div>
    </section>
  );
}
