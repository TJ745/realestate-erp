import type { Metadata } from "next";

import { requireSession } from "@/lib/auth/session";
import { OnboardingForm } from "@/modules/companies/components/onboarding-form";

export const metadata: Metadata = { title: "New company" };

/** Creating an additional company — unlike /onboarding, never redirects. */
export default async function NewCompanyPage() {
  await requireSession();
  return (
    <main className="flex min-h-svh items-center justify-center p-6">
      <OnboardingForm />
    </main>
  );
}
