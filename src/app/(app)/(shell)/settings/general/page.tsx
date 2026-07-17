import type { Metadata } from "next";

import { requirePermission } from "@/lib/auth/session";
import { prisma } from "@/lib/db";
import { CompanySettingsForm } from "@/modules/companies/components/company-settings-form";

export const metadata: Metadata = { title: "Company settings" };

export default async function GeneralSettingsPage() {
  const { membership } = await requirePermission("company:update");

  const company = await prisma.company.findUniqueOrThrow({
    where: { id: membership.companyId },
    select: {
      name: true,
      logo: true,
      email: true,
      phone: true,
      website: true,
      address: true,
      city: true,
      country: true,
      currency: true,
      timezone: true,
    },
  });

  return <CompanySettingsForm company={company} />;
}
