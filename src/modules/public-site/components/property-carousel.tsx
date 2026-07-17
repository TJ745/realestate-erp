"use client";

import { useEffect, useRef, useState } from "react";

import { PropertyCard } from "@/modules/public-site/components/property-card";
import type { PublicPropertyCard } from "@/modules/public-site/types";
import { cn } from "@/lib/utils";

export function PropertyCarousel({
  properties,
}: {
  properties: PublicPropertyCard[];
}) {
  const trackRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<(HTMLDivElement | null)[]>([]);
  const [active, setActive] = useState(0);

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const mostVisible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        if (mostVisible) {
          const index = cardRefs.current.findIndex((el) => el === mostVisible.target);
          if (index !== -1) setActive(index);
        }
      },
      { root: track, threshold: [0.5, 0.75, 1] },
    );

    for (const el of cardRefs.current) {
      if (el) observer.observe(el);
    }
    return () => observer.disconnect();
  }, [properties.length]);

  function scrollToIndex(index: number) {
    cardRefs.current[index]?.scrollIntoView({
      behavior: "smooth",
      inline: "start",
      block: "nearest",
    });
  }

  return (
    <div className="relative">
      <div
        ref={trackRef}
        className="flex snap-x snap-mandatory gap-5 overflow-x-auto pb-2 scrollbar-none [&::-webkit-scrollbar]:hidden"
      >
        {properties.map((property, i) => (
          <div
            key={property.id}
            ref={(el) => {
              cardRefs.current[i] = el;
            }}
            className="w-75 shrink-0 snap-start sm:w-80"
          >
            <PropertyCard property={property} />
          </div>
        ))}
      </div>
      {properties.length > 1 && (
        <div className="mt-6 flex justify-center gap-2">
          {properties.map((property, i) => (
            <button
              key={property.id}
              type="button"
              aria-label={`Go to slide ${i + 1}`}
              onClick={() => scrollToIndex(i)}
              className={cn(
                "size-2 rounded-full bg-primary transition-all",
                i === active && "ring-2 ring-primary ring-offset-2 ring-offset-background",
              )}
            />
          ))}
        </div>
      )}
    </div>
  );
}
