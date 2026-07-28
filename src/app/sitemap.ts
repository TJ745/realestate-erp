import type { MetadataRoute } from "next";

import { prisma } from "@/lib/db";
import { env } from "@/lib/env";

const STATIC_PATHS = [
  "/",
  "/features",
  "/pricing",
  "/about",
  "/contact",
  "/pproperties",
  "/request-access",
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = env.NEXT_PUBLIC_APP_URL;

  const units = await prisma.unit.findMany({
    where: { isPublished: true, slug: { not: null } },
    select: { slug: true, publishedAt: true },
  });

  return [
    ...STATIC_PATHS.map((path) => ({
      url: `${base}${path}`,
      lastModified: new Date(),
    })),
    ...units.map((unit) => ({
      url: `${base}/pproperties/${unit.slug}`,
      lastModified: unit.publishedAt ?? new Date(),
    })),
  ];
}
