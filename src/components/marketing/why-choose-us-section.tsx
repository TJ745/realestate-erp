"use client";

import Image from "next/image";
import { useState } from "react";

import { Reveal } from "@/components/marketing/reveal";
import { cn } from "@/lib/utils";
import { SAMPLE_WHY_CHOOSE_IMAGES } from "@/modules/public-site/sample-data";

const REASONS = [
  {
    title: "Expert agents",
    description:
      "Every listing on the platform is backed by a real agency team with deep local market knowledge.",
    image: SAMPLE_WHY_CHOOSE_IMAGES[0],
  },
  {
    title: "Extensive listings",
    description:
      "Access a wide range of properties across every price range and property type.",
    image: SAMPLE_WHY_CHOOSE_IMAGES[1],
  },
  {
    title: "Tailored listing solutions",
    description:
      "We understand that every agency has unique needs, and provide a platform that adapts to match.",
    image: SAMPLE_WHY_CHOOSE_IMAGES[2],
  },
  {
    title: "Built on trust",
    description:
      "Every action is permission-checked and audit-logged, so agencies and clients both know where they stand.",
    image: SAMPLE_WHY_CHOOSE_IMAGES[3],
  },
];

export function WhyChooseUsSection() {
  const [active, setActive] = useState(0);

  return (
    <section className="border-t border-border/60 bg-muted/20">
      <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <Reveal>
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-sm font-semibold text-primary">Why choose us</p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
              Why agencies choose Estate ERP
            </h2>
          </div>
        </Reveal>
        <div className="mt-12 grid gap-6 lg:grid-cols-2 lg:items-stretch">
          <div className="flex flex-col gap-4">
            {REASONS.map((reason, i) => (
              <Reveal key={reason.title} delay={i * 80}>
                <button
                  type="button"
                  onClick={() => setActive(i)}
                  aria-pressed={active === i}
                  className={cn(
                    "w-full rounded-xl p-6 text-left shadow-sm transition-all hover:-translate-y-0.5",
                    active === i
                      ? "bg-primary text-primary-foreground"
                      : "border bg-card hover:border-primary/30",
                  )}
                >
                  <h3 className="font-semibold">{reason.title}</h3>
                  <p
                    className={cn(
                      "mt-1 text-sm",
                      active === i
                        ? "text-primary-foreground/85"
                        : "text-muted-foreground",
                    )}
                  >
                    {reason.description}
                  </p>
                </button>
              </Reveal>
            ))}
          </div>
          <Reveal delay={100}>
            <div className="relative h-full min-h-100 overflow-hidden rounded-2xl border shadow-sm">
              {REASONS.map((reason, i) => (
                <Image
                  key={reason.image}
                  src={reason.image}
                  alt={reason.title}
                  fill
                  sizes="(max-width: 1024px) 100vw, 50vw"
                  className="object-cover transition-opacity duration-500"
                  style={{ opacity: active === i ? 1 : 0 }}
                  priority={i === 0}
                />
              ))}
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
