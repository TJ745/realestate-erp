import type { Metadata } from "next";
import { Mail, MapPin, Phone } from "lucide-react";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Reveal } from "@/components/marketing/reveal";
import { SectionHeading } from "@/components/marketing/section-heading";
import { MARKETING_CONTACT } from "@/lib/marketing-contact";

export const metadata: Metadata = {
  title: "Contact",
  description: "Get in touch with the Estate ERP team.",
};

const CHANNELS = [
  {
    icon: Mail,
    label: "Email",
    value: MARKETING_CONTACT.email,
    href: `mailto:${MARKETING_CONTACT.email}`,
  },
  {
    icon: Phone,
    label: "Phone",
    value: MARKETING_CONTACT.phone,
    href: `tel:${MARKETING_CONTACT.phoneHref}`,
  },
  {
    icon: MapPin,
    label: "Office",
    value: MARKETING_CONTACT.address,
    href: undefined,
  },
];

export default function ContactPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-20 sm:px-6 lg:px-8">
      <SectionHeading
        as="h1"
        eyebrow="Contact"
        title="Get in touch"
        description="Questions about the platform, a specific plan, or migrating existing data? We'd like to hear from you."
      />

      <Reveal delay={100}>
        <div className="mt-12 grid gap-4 sm:grid-cols-3">
          {CHANNELS.map((channel) => (
            <Card key={channel.label}>
              <CardContent className="flex flex-col items-center gap-2 pt-6 text-center">
                <div className="flex size-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <channel.icon className="size-5" />
                </div>
                <p className="text-sm font-medium">{channel.label}</p>
                {channel.href ? (
                  <a
                    href={channel.href}
                    className="text-sm text-muted-foreground hover:text-foreground"
                  >
                    {channel.value}
                  </a>
                ) : (
                  <p className="text-sm text-muted-foreground">
                    {channel.value}
                  </p>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      </Reveal>

      <Reveal delay={200}>
        <div className="mt-12 rounded-xl border bg-card p-8 text-center">
          <h2 className="text-lg font-semibold">
            Want to see it running on your own data first?
          </h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Every company gets a free 14-day trial with the full platform —
            no separate demo environment. Requests are reviewed before access
            is granted.
          </p>
          <Button className="mt-6 rounded-full" size="lg" asChild>
            <Link href="/request-access">Request access</Link>
          </Button>
        </div>
      </Reveal>
    </div>
  );
}
