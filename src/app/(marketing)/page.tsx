import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { getSession } from "@/lib/auth/session";
import { AboutSection } from "@/components/marketing/about-section";
import { CtaSection } from "@/components/marketing/cta-section";
import { FaqSection } from "@/components/marketing/faq-section";
import { FeaturedPropertiesSection } from "@/components/marketing/featured-properties-section";
import { HeroSection } from "@/components/marketing/hero-section";
import { LocationShowcaseSection } from "@/components/marketing/location-showcase-section";
import { PlatformFeaturesSection } from "@/components/marketing/platform-features-section";
import { PropertyCategoriesSection } from "@/components/marketing/property-categories-section";
import { RecommendedPropertiesSection } from "@/components/marketing/recommended-properties-section";
import { ServicesSection } from "@/components/marketing/services-section";
import { TeamSection } from "@/components/marketing/team-section";
import { TestimonialsSection } from "@/components/marketing/testimonials-section";
import { TopAgentsSection } from "@/components/marketing/top-agents-section";
import { WhyChooseUsSection } from "@/components/marketing/why-choose-us-section";

export const metadata: Metadata = {
  title: "Estate ERP — Real Estate ERP & Public Listings Platform",
  description:
    "CRM, leasing, sales, maintenance, and accounting for real estate agencies — with a public property listing site built in.",
};

export default async function MarketingHomePage() {
  const session = await getSession();
  if (session) redirect("/dashboard");

  return (
    <>
      <HeroSection />
      <ServicesSection />
      <AboutSection />
      <FeaturedPropertiesSection />
      <WhyChooseUsSection />
      <PropertyCategoriesSection />
      <RecommendedPropertiesSection />
      <TopAgentsSection />
      <TeamSection />
      <TestimonialsSection />
      <LocationShowcaseSection />
      <PlatformFeaturesSection />
      <FaqSection />
      <CtaSection />
    </>
  );
}
