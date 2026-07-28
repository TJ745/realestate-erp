import { Building2, DoorOpen, Globe2, MapPinned, Star } from "lucide-react";
import Image from "next/image";

import { HeroBackgroundCarousel } from "@/components/marketing/hero-background-carousel";
import { HeroSearchForm } from "@/components/marketing/hero-search-form";
import { Reveal } from "@/components/marketing/reveal";
import { getPlatformStats } from "@/modules/public-site/queries";
import {
  SAMPLE_AVATAR_STACK,
  SAMPLE_HERO_IMAGES,
} from "@/modules/public-site/sample-data";

export async function HeroSection() {
  const { companies, managedUnits, publishedUnits, cityCount } =
    await getPlatformStats();

  // Unlike every other section on this site, the hero background is always
  // the curated sample photography (never real published-unit photos) —
  // an explicit choice so the hero reliably shows a full 5-photo crossfade
  // instead of a single real photo repeating once one unit has an image.
  const images = SAMPLE_HERO_IMAGES;

  const stats = [
    { icon: Building2, value: companies, label: "Agencies on the platform" },
    { icon: DoorOpen, value: managedUnits, label: "Units managed" },
    { icon: Globe2, value: publishedUnits, label: "Live public listings" },
    { icon: MapPinned, value: cityCount, label: "Cities covered" },
  ];

  return (
    <section className="relative isolate flex min-h-svh flex-col overflow-hidden">
      <HeroBackgroundCarousel images={images} />

      <div className="mx-auto flex w-full max-w-7xl flex-1 flex-col justify-center px-4 py-20 sm:px-6 lg:px-8">
        <Reveal>
          <h1 className="max-w-2xl text-4xl font-bold tracking-tight text-balance text-white sm:text-5xl lg:text-6xl">
            Find your dream property
            <span className="block text-primary">with Estate ERP.</span>
          </h1>
        </Reveal>
        <Reveal delay={100}>
          <p className="mt-6 max-w-xl text-lg text-white/80">
            One platform for CRM, leasing, sales, maintenance, and accounting —
            with a public listing site built in. Publish a unit from your
            dashboard and it&apos;s live in seconds.
          </p>
        </Reveal>

        <Reveal delay={200}>
          <div className="mt-8 max-w-2xl">
            <HeroSearchForm />
          </div>
        </Reveal>

        <Reveal delay={280}>
          <div className="mt-6 flex items-center gap-3">
            <div className="flex -space-x-3">
              {SAMPLE_AVATAR_STACK.map((src) => (
                <div
                  key={src}
                  className="relative size-9 overflow-hidden rounded-full ring-2 ring-white/80"
                >
                  <Image
                    src={src}
                    alt=""
                    fill
                    sizes="36px"
                    className="object-cover"
                  />
                </div>
              ))}
            </div>
            <div className="text-sm text-white/90">
              <div className="flex items-center gap-1 text-amber-400">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Star key={i} className="size-3.5 fill-current" />
                ))}
              </div>
              <p>Trusted by {companies}+ agencies on the platform</p>
            </div>
          </div>
        </Reveal>
      </div>

      <Reveal delay={80}>
        <div className="relative border-t border-white/10 bg-black/40 backdrop-blur-sm">
          <div className="mx-auto grid max-w-7xl grid-cols-2 gap-6 px-4 py-8 sm:px-6 lg:grid-cols-4 lg:px-8">
            {stats.map((stat) => (
              <div key={stat.label} className="flex items-center gap-3">
                <div className="flex size-11 shrink-0 items-center justify-center rounded-full border border-white/20 bg-white/10">
                  <stat.icon className="size-5 text-white" />
                </div>
                <div>
                  <p className="text-2xl font-bold tracking-tight text-white">
                    {stat.value.toLocaleString()}+
                  </p>
                  <p className="text-xs text-white/70">{stat.label}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </Reveal>
    </section>
  );
}
