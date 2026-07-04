import type { Metadata } from "next";
import { Suspense } from "react";

import { SignInForm } from "@/modules/auth/components/sign-in-form";

export const metadata: Metadata = { title: "Sign in" };

export default function SignInPage() {
  return (
    // Suspense required: the form reads useSearchParams (callbackUrl).
    <Suspense>
      <SignInForm />
    </Suspense>
  );
}
