import { Building2, Globe, Mail, MapPin, Phone } from "lucide-react";
import Link from "next/link";

import { MARKETING_CONTACT } from "@/lib/marketing-contact";
import { getListingCities } from "@/modules/public-site/queries";

const QUICK_LINKS = [
  { href: "/", label: "Home" },
  { href: "/about", label: "About us" },
  { href: "/features", label: "Features" },
  { href: "/pproperties", label: "Properties" },
  { href: "/contact", label: "Contact us" },
];

// lucide-react no longer ships brand/social glyphs — minimal inline outlines instead.
function FacebookIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" {...props}>
      <path d="M13.5 21v-8.2h2.75l.41-3.2h-3.16V7.55c0-.93.26-1.56 1.59-1.56h1.7V3.14C15.98 3.1 14.99 3 13.83 3c-2.42 0-4.08 1.48-4.08 4.19v2.41H7v3.2h2.75V21h3.75Z" />
    </svg>
  );
}
function LinkedinIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" {...props}>
      <path d="M6.94 8.5H3.56V21h3.38V8.5ZM5.25 3a1.96 1.96 0 1 0 0 3.92 1.96 1.96 0 0 0 0-3.92ZM21 21v-7.09c0-3.42-1.83-5.01-4.27-5.01-1.97 0-2.85 1.08-3.34 1.84V8.5H10V21h3.38v-6.29c0-.6.04-1.2.22-1.63.19-.5.63-1.02 1.36-1.02.96 0 1.35.73 1.35 1.8V21H21Z" />
    </svg>
  );
}
function InstagramIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" {...props}>
      <rect x="3.5" y="3.5" width="17" height="17" rx="4.5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.2" cy="6.8" r="0.6" fill="currentColor" stroke="none" />
    </svg>
  );
}
function YoutubeIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" {...props}>
      <path d="M22 8.2s-.2-1.55-.83-2.23c-.8-.87-1.7-.88-2.1-.93C16.2 4.8 12 4.8 12 4.8h-.01s-4.2 0-7.06.24c-.4.05-1.3.06-2.1.93C2.2 6.65 2 8.2 2 8.2S1.79 10 1.79 11.8v1.4c0 1.8.21 3.6.21 3.6s.2 1.55.83 2.23c.8.87 1.85.84 2.32.93 1.68.16 6.85.24 6.85.24s4.2-.01 7.06-.24c.4-.05 1.3-.06 2.1-.93.63-.68.83-2.23.83-2.23s.21-1.8.21-3.6v-1.4c0-1.8-.21-3.6-.21-3.6ZM9.96 14.98V8.62l5.6 3.19-5.6 3.17Z" />
    </svg>
  );
}

const SOCIAL_LINKS = [
  { href: "https://facebook.com", label: "Facebook", icon: FacebookIcon },
  { href: "https://linkedin.com", label: "LinkedIn", icon: LinkedinIcon },
  { href: "https://instagram.com", label: "Instagram", icon: InstagramIcon },
  { href: "https://youtube.com", label: "YouTube", icon: YoutubeIcon },
];

export async function MarketingFooter() {
  const cities = (await getListingCities()).slice(0, 5);

  return (
    <footer className="border-t border-border/60">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-[1.4fr_1fr_1fr_1fr] lg:px-8">
        <div>
          <div className="flex items-center gap-2 text-lg font-semibold">
            <div className="flex size-8 items-center justify-center rounded-md bg-primary text-primary-foreground">
              <Building2 className="size-5" />
            </div>
            Estate ERP
          </div>
          <p className="mt-3 max-w-xs text-sm text-muted-foreground">
            The all-in-one platform for real estate agencies — CRM, leasing,
            sales, maintenance, accounting, and a public listing site, in one
            place.
          </p>
          <div className="mt-5 flex items-center gap-2.5">
            {SOCIAL_LINKS.map((social) => (
              <a
                key={social.label}
                href={social.href}
                target="_blank"
                rel="noreferrer noopener"
                aria-label={social.label}
                className="flex size-9 items-center justify-center rounded-full bg-card text-foreground shadow-sm transition-colors hover:bg-primary hover:text-primary-foreground"
              >
                <social.icon className="size-4" />
              </a>
            ))}
          </div>
        </div>

        <div>
          <h3 className="text-sm font-semibold">Quick links</h3>
          <ul className="mt-3 space-y-2">
            {QUICK_LINKS.map((link) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  className="text-sm text-muted-foreground transition-colors hover:text-foreground"
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h3 className="text-sm font-semibold">Near place</h3>
          {cities.length > 0 ? (
            <ul className="mt-3 space-y-2">
              {cities.map((city) => (
                <li key={city}>
                  <Link
                    href={`/pproperties?city=${encodeURIComponent(city)}`}
                    className="text-sm text-muted-foreground transition-colors hover:text-foreground"
                  >
                    {city}
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-3 text-sm text-muted-foreground">
              Not available, please add a property to show it here.
            </p>
          )}
        </div>

        <div>
          <h3 className="text-sm font-semibold">Contact us</h3>
          <ul className="mt-3 space-y-3">
            <li className="flex items-center gap-2 text-sm text-muted-foreground">
              <Phone className="size-4 shrink-0" />
              {MARKETING_CONTACT.phone}
            </li>
            <li className="flex items-center gap-2 text-sm text-muted-foreground">
              <MapPin className="size-4 shrink-0" />
              {MARKETING_CONTACT.address}
            </li>
            <li className="flex items-center gap-2 text-sm text-muted-foreground">
              <Mail className="size-4 shrink-0" />
              {MARKETING_CONTACT.email}
            </li>
            <li className="flex items-center gap-2 text-sm text-muted-foreground">
              <Globe className="size-4 shrink-0" />
              {MARKETING_CONTACT.website}
            </li>
          </ul>
        </div>
      </div>
      <div className="border-t border-border/60">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-4 py-6 text-xs text-muted-foreground sm:flex-row sm:px-6 lg:px-8">
          <p>© {new Date().getFullYear()} Estate ERP. All rights reserved.</p>
          <div className="flex items-center gap-4">
            <Link href="#" className="hover:text-foreground">
              Privacy policy
            </Link>
            <span className="text-border">|</span>
            <Link href="#" className="hover:text-foreground">
              Terms of service
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
