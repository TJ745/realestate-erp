import type { Metadata } from "next";
import { Suspense } from "react";

import { ResetPasswordForm } from "@/modules/auth/components/reset-password-form";

export const metadata: Metadata = { title: "Reset password" };

export default function ResetPasswordPage() {
  // Suspense required: the form reads useSearchParams (token).
  return (
    <Suspense>
      <ResetPasswordForm />
    </Suspense>
  );
}
