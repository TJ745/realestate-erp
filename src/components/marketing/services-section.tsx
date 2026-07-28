import { Building2, KeyRound, ShoppingBag } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

import { Reveal } from "@/components/marketing/reveal";
import { SAMPLE_SERVICE_IMAGES } from "@/modules/public-site/sample-data";

const SERVICES = [
  {
    icon: ShoppingBag,
    title: "Buy a property",
    description: "Browse units for sale, from studios to full villas.",
    href: "/pproperties?listingType=SALE",
    cta: "Browse for sale",
    image: SAMPLE_SERVICE_IMAGES.buy,
  },
  {
    icon: KeyRound,
    title: "Rent a property",
    description: "Find your next home or workspace, ready to move in.",
    href: "/pproperties?listingType=RENT",
    cta: "Browse for rent",
    image: SAMPLE_SERVICE_IMAGES.rent,
  },
  {
    icon: Building2,
    title: "List your agency",
    description: "Run your business on Estate ERP and publish listings here.",
    href: "/request-access",
    cta: "Request access",
    image: SAMPLE_SERVICE_IMAGES.list,
  },
];

export function ServicesSection() {
  return (
    <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
      <div className="grid gap-5 sm:grid-cols-3">
        {SERVICES.map((service, i) => (
          <Reveal key={service.title} delay={i * 80}>
            <Link
              href={service.href}
              className="group flex h-full flex-col overflow-hidden rounded-xl border bg-card shadow-sm transition-all hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-md"
            >
              <div className="relative aspect-4/3 w-full overflow-hidden">
                <Image
                  src={service.image}
                  alt=""
                  fill
                  sizes="(max-width: 640px) 100vw, 33vw"
                  className="object-cover transition-transform duration-300 group-hover:scale-105"
                />
              </div>
              <div className="flex flex-1 flex-col p-6">
                <div className="flex size-11 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <service.icon className="size-5" />
                </div>
                <h3 className="mt-4 font-semibold">{service.title}</h3>
                <p className="mt-1 text-sm text-muted-foreground">
                  {service.description}
                </p>
                <span className="mt-4 text-sm font-medium text-primary group-hover:underline">
                  {service.cta} →
                </span>
              </div>
            </Link>
          </Reveal>
        ))}
      </div>
    </section>
  );
}
