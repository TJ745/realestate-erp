import type { Metadata } from "next";
import { Check } from "lucide-react";
import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { Reveal } from "@/components/marketing/reveal";
import { SectionHeading } from "@/components/marketing/section-heading";

export const metadata: Metadata = {
  title: "Pricing",
  description:
    "Simple, seat-based pricing for real estate agencies of every size — start with a 14-day free trial.",
};

const PLANS = [
  {
    name: "Starter",
    price: "Free",
    period: "14-day trial",
    description: "Try the full platform with your own data before you pay.",
    seats: "Up to 5 seats",
    highlighted: false,
    features: [
      "All 12 modules, no feature gating",
      "Unlimited published listings",
      "Owner, tenant & vendor portals",
      "Email support",
    ],
  },
  {
    name: "Professional",
    price: "Contact us",
    period: "per month",
    description: "For agencies running day-to-day operations on the platform.",
    seats: "Up to 25 seats",
    highlighted: true,
    features: [
      "Everything in Starter",
      "Custom roles & permission tuning",
      "Automation rules (round-robin, reminders)",
      "Priority support",
    ],
  },
  {
    name: "Enterprise",
    price: "Contact us",
    period: "per month",
    description: "For multi-branch agencies and larger portfolios.",
    seats: "Unlimited seats",
    highlighted: false,
    features: [
      "Everything in Professional",
      "Multiple branches & advanced audit",
      "Dedicated onboarding",
      "SLA-backed support",
    ],
  },
];

export default function PricingPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 lg:px-8">
      <SectionHeading
        as="h1"
        eyebrow="Pricing"
        title="Pricing that scales with your team"
        description="Seat-based pricing, no per-listing fees. Portal seats for owners, tenants, and vendors are always free."
      />

      <div className="mt-16 grid gap-6 lg:grid-cols-3">
        {PLANS.map((plan, i) => (
          <Reveal key={plan.name} delay={i * 100}>
            <Card
              className={cn(
                "h-full",
                plan.highlighted && "border-primary shadow-lg shadow-primary/10",
              )}
            >
              <CardHeader>
                <div className="flex items-center gap-2">
                  <h2 className="text-lg font-semibold">{plan.name}</h2>
                  {plan.highlighted && <Badge>Most popular</Badge>}
                </div>
                <p className="text-sm text-muted-foreground">
                  {plan.description}
                </p>
              </CardHeader>
              <CardContent className="space-y-6">
                <div>
                  <span className="text-3xl font-bold">{plan.price}</span>
                  <span className="ml-1 text-sm text-muted-foreground">
                    {plan.period}
                  </span>
                </div>
                <p className="text-sm font-medium">{plan.seats}</p>
                <ul className="space-y-2 text-sm">
                  {plan.features.map((feature) => (
                    <li key={feature} className="flex items-start gap-2">
                      <Check className="mt-0.5 size-4 shrink-0 text-primary" />
                      {feature}
                    </li>
                  ))}
                </ul>
                <Button
                  className="w-full rounded-full"
                  variant={plan.highlighted ? "default" : "outline"}
                  asChild
                >
                  <Link href="/request-access">Request access</Link>
                </Button>
              </CardContent>
            </Card>
          </Reveal>
        ))}
      </div>
    </div>
  );
}
