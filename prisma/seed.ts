/**
 * Global seed — platform-level data only. Company-scoped data (roles,
 * branches) is seeded per company at onboarding, not here.
 * Run with: npx prisma db seed
 */
import "dotenv/config";

import { neonConfig } from "@neondatabase/serverless";
import { PrismaNeon } from "@prisma/adapter-neon";
import ws from "ws";

import { PrismaClient } from "../src/generated/prisma/client";

neonConfig.webSocketConstructor = ws;

const prisma = new PrismaClient({
  adapter: new PrismaNeon({ connectionString: process.env.DATABASE_URL! }),
});

const FEATURE_FLAGS = [
  {
    key: "ai_assistant",
    description: "Enterprise AI copilot (search, summaries, drafting).",
    enabledByDefault: false,
  },
  {
    key: "automation_engine",
    description: "Configurable workflow automation.",
    enabledByDefault: false,
  },
  {
    key: "whatsapp_notifications",
    description: "Outbound WhatsApp notifications and history.",
    enabledByDefault: false,
  },
  {
    key: "owner_portal",
    description: "Dedicated portal for property owners.",
    enabledByDefault: true,
  },
  {
    key: "tenant_portal",
    description: "Dedicated portal for tenants.",
    enabledByDefault: true,
  },
  {
    key: "vendor_portal",
    description: "Dedicated portal for vendors.",
    enabledByDefault: false,
  },
];

async function main() {
  for (const flag of FEATURE_FLAGS) {
    await prisma.featureFlag.upsert({
      where: { key: flag.key },
      update: {
        description: flag.description,
        enabledByDefault: flag.enabledByDefault,
      },
      create: flag,
    });
  }
  console.log(`Seeded ${FEATURE_FLAGS.length} feature flags.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
