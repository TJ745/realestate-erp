import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      // UploadThing-hosted files (property photos, avatars, logos, documents).
      { protocol: "https", hostname: "*.ufs.sh" },
      // Placeholder imagery for marketing-site sections with no real data yet
      // (src/modules/public-site/sample-data.ts) — swapped for real uploads
      // as soon as real units/agents exist.
      { protocol: "https", hostname: "picsum.photos" },
      { protocol: "https", hostname: "i.pravatar.cc" },
    ],
  },
};

export default nextConfig;
