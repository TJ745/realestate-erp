import { ArrowUpRight } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { Reveal } from "@/components/marketing/reveal";
import { SAMPLE_ABOUT_IMAGES } from "@/modules/public-site/sample-data";

function RotatingBadge() {
  return (
    <div className="relative flex size-28 shrink-0 items-center justify-center">
      <svg
        viewBox="0 0 200 200"
        className="absolute inset-0 size-full animate-[spin_18s_linear_infinite]"
      >
        <defs>
          <path
            id="about-badge-path"
            d="M 100,100 m -82,0 a 82,82 0 1,1 164,0 a 82,82 0 1,1 -164,0"
          />
        </defs>
        <text
          className="fill-primary text-[13px] font-semibold"
          style={{ letterSpacing: "2px" }}
        >
          <textPath href="#about-badge-path" startOffset="0%">
            ESTATE ERP • REAL ESTATE, RUN RIGHT •
          </textPath>
        </text>
      </svg>
      <div className="flex size-12 items-center justify-center rounded-full bg-primary/10 text-primary">
        <ArrowUpRight className="size-5" />
      </div>
    </div>
  );
}

export function AboutSection() {
  return (
    <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
      <div className="grid gap-8 lg:grid-cols-3 lg:items-start">
        <div>
          <Reveal>
            <p className="text-sm font-semibold text-primary">About us</p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
              Built for how agencies actually run
            </h2>
          </Reveal>
          <Reveal delay={80}>
            <div className="relative mt-6 aspect-square overflow-hidden rounded-2xl border shadow-sm">
              <Image
                src={SAMPLE_ABOUT_IMAGES[0]}
                alt=""
                fill
                sizes="(max-width: 1024px) 50vw, 33vw"
                className="object-fill"
              />
            </div>
          </Reveal>
        </div>

        <Reveal delay={120}>
          <div className="relative aspect-3/4 overflow-hidden rounded-2xl border shadow-sm lg:-mt-16">
            <Image
              src={SAMPLE_ABOUT_IMAGES[1]}
              alt=""
              fill
              sizes="(max-width: 1024px) 50vw, 33vw"
              className="object-fill"
            />
          </div>
        </Reveal>

        <div className="flex flex-col items-start gap-6 lg:pt-4">
          <Reveal delay={160}>
            <RotatingBadge />
          </Reveal>
          <Reveal delay={200}>
            <p className="text-muted-foreground">
              Estate ERP started from a simple frustration: real estate teams
              were stitching together a CRM, a spreadsheet for leases, and a
              separate listings site just to run day-to-day operations. We built
              the alternative — CRM, leasing, sales, maintenance, and accounting
              in one system, with a public listing site that publishes straight
              from your own data.
            </p>
          </Reveal>
          <Reveal delay={240}>
            <Button asChild className="rounded-full px-5">
              <Link href="/request-access">
                List your agency
                <ArrowUpRight className="size-4" />
              </Link>
            </Button>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
