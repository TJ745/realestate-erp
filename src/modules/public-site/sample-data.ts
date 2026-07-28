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

export const SAMPLE_WHY_CHOOSE_IMAGES: string[] = [
  "/images/why/1.jpg",
  "/images/why/2.jpg",
  "/images/why/3.jpg",
  "/images/why/4.png",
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
    image: "/images/avatar/sample.jpg",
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
    photo: "/images/testimonials/1.jpg",
  },
  {
    quote:
      "Publishing a unit the moment it's available — no re-typing it into a listings portal — has saved us hours every week.",
    name: "Farid S.",
    role: "Property Manager",
    avatar: pravatar("erp-testimonial-2"),
    photo: "/images/testimonials/2.jpg",
  },
  {
    quote:
      "The role-based permissions meant we could onboard our whole team without worrying about who could see what.",
    name: "Layla K.",
    role: "Company Owner",
    avatar: pravatar("erp-testimonial-3"),
    photo: "/images/testimonials/3.jpg",
  },
];
