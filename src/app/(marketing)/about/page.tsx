import type { Metadata } from "next";
import { Building2, DoorOpen, Globe2, MapPinned } from "lucide-react";
import Image from "next/image";

import { Reveal } from "@/components/marketing/reveal";
import { SectionHeading } from "@/components/marketing/section-heading";
import { getPlatformStats } from "@/modules/public-site/queries";
import { SAMPLE_ABOUT_PAGE_IMAGE } from "@/modules/public-site/sample-data";

export const metadata: Metadata = {
  title: "About",
  description:
    "Why we built a real estate ERP that also runs a public listing site.",
};

// Otherwise Next statically prerenders this page at build time — since it has
// no session check to force dynamic rendering the way the homepage does —
// and the platform stats below would freeze at whatever they were at the
// last deploy instead of staying live.
export const dynamic = "force-dynamic";

export default async function AboutPage() {
  const { companies, managedUnits, publishedUnits, cityCount } =
    await getPlatformStats();

  const stats = [
    { icon: Building2, value: companies, label: "Agencies on the platform" },
    { icon: DoorOpen, value: managedUnits, label: "Units managed" },
    { icon: Globe2, value: publishedUnits, label: "Live public listings" },
    { icon: MapPinned, value: cityCount, label: "Cities covered" },
  ];

  return (
    <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 lg:px-8">
      <SectionHeading as="h1" eyebrow="About us" title="About Estate ERP" />

      <div className="mt-12 grid gap-10 lg:grid-cols-2 lg:items-center">
        <Reveal>
          <div className="relative aspect-4/3 overflow-hidden rounded-2xl border shadow-sm">
            <Image
              src={SAMPLE_ABOUT_PAGE_IMAGE}
              alt=""
              fill
              sizes="(max-width: 1024px) 100vw, 50vw"
              className="object-cover"
            />
          </div>
        </Reveal>
        <Reveal delay={100}>
          <p className="text-muted-foreground">
            Most real estate agencies run on a patchwork of tools: a CRM for
            leads, a spreadsheet for leases, a separate accounting package, and
            a third-party listings site that never quite matches what&apos;s
            actually in inventory. Estate ERP exists to close that gap — one
            platform that covers the entire operation, from the first lead to
            the signed lease to the published listing.
          </p>
        </Reveal>
      </div>

      <Reveal delay={140}>
        <div className="mt-10 space-y-6 text-muted-foreground">
          <p>
            Every module — CRM, properties, leasing, sales, maintenance,
            accounting, HR — shares the same underlying data, so a unit&apos;s
            status, a tenant&apos;s balance, or an agent&apos;s commission is
            always consistent, no matter which screen you&apos;re looking at it
            from. When a unit is ready to advertise, publishing it to the public
            site is a single toggle, not a re-entry into another system.
          </p>
          <p>
            We built it multi-tenant from the ground up: every company&apos;s
            operational data is strictly isolated, roles are fully customizable,
            and every mutation is audit-logged. Owners, tenants, and vendors get
            their own portals — scoped to exactly their own records — without
            ever becoming a staff seat.
          </p>
        </div>
      </Reveal>

      <Reveal delay={180}>
        <div className="mt-16 grid grid-cols-2 gap-8 rounded-2xl border bg-card px-4 py-10 sm:px-6 lg:grid-cols-4">
          {stats.map((stat) => (
            <div
              key={stat.label}
              className="flex flex-col items-center text-center"
            >
              <div className="flex size-14 items-center justify-center rounded-full border-2 border-primary/20 bg-primary/10">
                <stat.icon className="size-6 text-primary" />
              </div>
              <p className="mt-3 text-3xl font-bold tracking-tight">
                {stat.value.toLocaleString()}+
              </p>
              <p className="mt-1 text-sm text-muted-foreground">{stat.label}</p>
            </div>
          ))}
        </div>
      </Reveal>
    </div>
  );
}
