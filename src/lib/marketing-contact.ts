/**
 * Single source of truth for Estate ERP's own placeholder contact details,
 * shown on the marketing site's footer and Contact page. Kept in one place
 * so the two can't drift into two different fake identities.
 */
export const MARKETING_CONTACT = {
  email: "support@estateerp.com",
  phone: "+1 123 456 7890",
  phoneHref: "+11234567890",
  address: "421 Market Street, Suite 200",
  website: "estateerp.com",
} as const;
