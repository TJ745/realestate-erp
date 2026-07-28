import type { Metadata } from "next";

import { Reveal } from "@/components/marketing/reveal";
import { SectionHeading } from "@/components/marketing/section-heading";
import { RequestAccessForm } from "@/modules/admin/components/request-access-form";

export const metadata: Metadata = {
  title: "Request access",
  description: "Request access to Estate ERP for your real estate agency.",
};

export default function RequestAccessPage() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-20 sm:px-6 lg:px-8">
      <SectionHeading
        as="h1"
        eyebrow="Get started"
        title="Request access"
        description="Tell us about your agency and we'll review your request — approved requests get an email with next steps to create their account."
      />
      <Reveal delay={100}>
        <div className="mt-10">
          <RequestAccessForm />
        </div>
      </Reveal>
    </div>
  );
}
