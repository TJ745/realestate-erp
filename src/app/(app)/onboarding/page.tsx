import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { requireSession } from "@/lib/auth/session";
import { OnboardingForm } from "@/modules/companies/components/onboarding-form";

export const metadata: Metadata = { title: "Set up your company" };

export default async function OnboardingPage() {
  const ctx = await requireSession();
  // Users who already belong to a company skip onboarding.
  if (ctx.membership) redirect("/dashboard");

  return (
    <main className="flex min-h-svh items-center justify-center p-6">
      <OnboardingForm />
    </main>
  );
}
