import {
  Briefcase,
  Building,
  Building2,
  Home,
  LayoutGrid,
  SquareParking,
  Store,
  Trees,
  Warehouse,
  type LucideIcon,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";

import { EmptyState } from "@/components/ui/empty-state";
import { Reveal } from "@/components/marketing/reveal";
import { getCategoryCounts } from "@/modules/public-site/queries";

function categoryImage(type: string): string {
  return `https://picsum.photos/seed/erp-cat-${type.toLowerCase()}/480/360`;
}

const TYPE_META: Record<string, { label: string; icon: LucideIcon }> = {
  APARTMENT: { label: "Apartments", icon: Building2 },
  STUDIO: { label: "Studios", icon: Home },
  VILLA: { label: "Villas", icon: Home },
  TOWNHOUSE: { label: "Townhouses", icon: Building },
  OFFICE: { label: "Offices", icon: Briefcase },
  RETAIL: { label: "Retail", icon: Store },
  WAREHOUSE: { label: "Warehouses", icon: Warehouse },
  LAND: { label: "Land", icon: Trees },
  PARKING: { label: "Parking", icon: SquareParking },
  OTHER: { label: "Other", icon: LayoutGrid },
};

export async function PropertyCategoriesSection() {
  const categories = await getCategoryCounts();

  return (
    <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
      <Reveal>
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-3xl font-bold tracking-tight">
            Browse by property type
          </h2>
          <p className="mt-3 text-muted-foreground">
            Find exactly what you're looking for, by category.
          </p>
        </div>
      </Reveal>
      {categories.length > 0 ? (
        <div className="mt-10 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
          {categories.map((category, i) => {
            const meta = TYPE_META[category.type] ?? {
              label: category.type,
              icon: LayoutGrid,
            };
            return (
              <Reveal key={category.type} delay={i * 50}>
                <Link
                  href={`/pproperties?type=${category.type}`}
                  className="group relative block aspect-4/3 overflow-hidden rounded-xl border shadow-sm transition-all hover:-translate-y-0.5 hover:border-primary/50 hover:shadow-md"
                >
                  <Image
                    src={categoryImage(category.type)}
                    alt=""
                    fill
                    sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 20vw"
                    className="object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-linear-to-t from-black/70 via-black/10 to-transparent" />
                  <div className="absolute inset-x-0 bottom-0 flex flex-col items-center gap-1 p-4 text-center text-white">
                    <div className="flex size-9 items-center justify-center rounded-lg bg-white/15 backdrop-blur-sm">
                      <meta.icon className="size-4.5" />
                    </div>
                    <p className="font-medium">{meta.label}</p>
                    <p className="text-xs text-white/80">
                      {category.count} listing{category.count === 1 ? "" : "s"}
                    </p>
                  </div>
                </Link>
              </Reveal>
            );
          })}
        </div>
      ) : (
        <div className="mt-10">
          <EmptyState
            icon={LayoutGrid}
            title="Not available"
            description="Please add a property and publish it to show it here."
          />
        </div>
      )}
    </section>
  );
}
