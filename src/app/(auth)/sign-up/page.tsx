import type { Metadata } from "next";
import { Suspense } from "react";

import { SignUpForm } from "@/modules/auth/components/sign-up-form";

export const metadata: Metadata = { title: "Create account" };

export default function SignUpPage() {
  return (
    // Suspense required: the form reads useSearchParams (callbackUrl).
    <Suspense>
      <SignUpForm />
    </Suspense>
  );
}
