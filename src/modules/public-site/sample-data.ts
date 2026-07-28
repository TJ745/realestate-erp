/**
 * Placeholder decorative content for the marketing site — hero/service/about
 * photography and the static team/testimonials copy. Sections driven by real
 * platform data (properties, categories, agents, locations) do NOT fall back
 * to sample rows here — they show an "Not available" empty state instead
 * when there's nothing real to display yet (see each section component).
 *
 * Images are seeded placeholder services (not Housa's assets, not real
 * listing photos): Lorem Picsum for property/building photography, Pravatar
 * for people. Both are standard, free, license-safe dev placeholders —
 * seeded so the same card always renders the same image.
 */

function picsum(seed: string, w: number, h: number): string {
  return `https://picsum.photos/seed/${seed}/${w}/${h}`;
}

function pravatar(seed: string): string {
  return `https://i.pravatar.cc/300?u=${seed}`;
}

/** Decorative avatar stack for the hero's "trusted by" badge — not real users. */
export const SAMPLE_AVATAR_STACK: string[] = [
  pravatar("erp-hero-avatar-1"),
  pravatar("erp-hero-avatar-2"),
  pravatar("erp-hero-avatar-3"),
  pravatar("erp-hero-avatar-4"),
];

export const SAMPLE_HERO_IMAGES: string[] = [
  "/images/hero/1.png",
  "/images/hero/2.jpg",
  "/images/hero/3.webp",
  "/images/hero/4.jpg",
  "/images/hero/5.jpg",
];

export const SAMPLE_SERVICE_IMAGES: Record<string, string> = {
  buy: "/images/service/villa.png",
  rent: "/images/service/buildings.jpg",
  list: "/images/service/agency.jpg",
};

/**
 * One placeholder photo per "Why choose us" reason, swapped in when its
 * card is clicked. Picsum has no keyword/content search, so these are just
 * visually distinct placeholders (not actual photos of agents/listings/etc)
 * — swap each for a real, relevant photo later, same as every other
 * placeholder image in this file.
 */
export const SAMPLE_WHY_CHOOSE_IMAGES: string[] = [
  picsum("erp-why-choose-agents", 900, 900),
  picsum("erp-why-choose-listings", 900, 900),
  picsum("erp-why-choose-tailored", 900, 900),
  picsum("erp-why-choose-trust", 900, 900),
];

export const SAMPLE_ABOUT_IMAGES: [string, string] = [
  "/images/about/1.jpg",
  "/images/about/2.jpg",
];

export const SAMPLE_ABOUT_PAGE_IMAGE: string = "/images/about/3.jpeg";

export const SAMPLE_TEAM: { name: string; role: string; image: string }[] = [
  {
    name: "Talha Jamil",
    role: "Founder & Full-stack Developer",
    image: pravatar("erp-team-1"),
  },
];

export const SAMPLE_TESTIMONIALS: {
  quote: string;
  name: string;
  role: string;
  avatar: string;
  photo: string;
}[] = [
  {
    quote:
      "We used to juggle a CRM, a spreadsheet for leases, and a separate listings site. Now it's one login and one dataset.",
    name: "Amina R.",
    role: "Branch Manager, property agency",
    avatar: pravatar("erp-testimonial-1"),
    photo: picsum("erp-testimonial-1", 800, 900),
  },
  {
    quote:
      "Publishing a unit the moment it's available — no re-typing it into a listings portal — has saved us hours every week.",
    name: "Farid S.",
    role: "Property Manager",
    avatar: pravatar("erp-testimonial-2"),
    photo: picsum("erp-testimonial-2", 800, 900),
  },
  {
    quote:
      "The role-based permissions meant we could onboard our whole team without worrying about who could see what.",
    name: "Layla K.",
    role: "Company Owner",
    avatar: pravatar("erp-testimonial-3"),
    photo: picsum("erp-testimonial-3", 800, 900),
  },
];
