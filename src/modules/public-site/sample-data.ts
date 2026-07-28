/**
 * Placeholder content for marketing-site sections that have no real data yet
 * (fresh/demo instance). Every section that uses this prefers real data —
 * these rows only fill in until real units/agents/companies exist, so this
 * file is safe to delete once every section below has real data to show.
 *
 * Images are seeded placeholder services (not Housa's assets, not real
 * listing photos): Lorem Picsum for property/building photography, Pravatar
 * for people. Both are standard, free, license-safe dev placeholders —
 * seeded so the same card always renders the same image.
 */

import type { PublicPropertyCard } from "@/modules/public-site/types";
import type { TopAgent } from "@/modules/public-site/queries";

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

export const SAMPLE_WHY_CHOOSE_IMAGE: string = picsum(
  "erp-why-choose",
  900,
  900,
);

export const SAMPLE_ABOUT_IMAGES: [string, string] = [
  "/images/about/1.jpg",
  "/images/about/2.jpg",
];

export const SAMPLE_ABOUT_PAGE_IMAGE: string = picsum(
  "erp-about-page",
  1000,
  750,
);

function daysAgo(n: number): string {
  return new Date(Date.now() - n * 24 * 60 * 60 * 1000).toISOString();
}

/** Sample cards use an empty slug — property-card.tsx routes those to /pproperties instead of a fake detail page. */
export const SAMPLE_PROPERTIES: PublicPropertyCard[] = [
  {
    id: "sample-1",
    slug: "",
    unitNumber: "12B",
    type: "APARTMENT",
    bedrooms: 2,
    bathrooms: 2,
    sizeSqm: 95,
    listingType: "RENT",
    rentPrice: 28000,
    salePrice: null,
    currency: "USD",
    city: "Los Angeles",
    address: "179 Sampson Street",
    buildingName: "Skyline Residences",
    coverImage: picsum("erp-prop-1", 800, 600),
    photoCount: 5,
    featured: true,
    publishedAt: daysAgo(2),
  },
  {
    id: "sample-2",
    slug: "",
    unitNumber: "4",
    type: "VILLA",
    bedrooms: 5,
    bathrooms: 4,
    sizeSqm: 320,
    listingType: "SALE",
    rentPrice: null,
    salePrice: 1250000,
    currency: "USD",
    city: "Marbella",
    address: "4 Greenville Court",
    buildingName: "Greenville Estate",
    coverImage: picsum("erp-prop-2", 800, 600),
    photoCount: 8,
    featured: true,
    publishedAt: daysAgo(5),
  },
  {
    id: "sample-3",
    slug: "",
    unitNumber: "301",
    type: "STUDIO",
    bedrooms: 1,
    bathrooms: 1,
    sizeSqm: 42,
    listingType: "RENT",
    rentPrice: 14500,
    salePrice: null,
    currency: "USD",
    city: "New York",
    address: "2323 Dancing Dove",
    buildingName: "Harbor View Lofts",
    coverImage: picsum("erp-prop-3", 800, 600),
    photoCount: 4,
    featured: false,
    publishedAt: daysAgo(30),
  },
  {
    id: "sample-4",
    slug: "",
    unitNumber: "7",
    type: "TOWNHOUSE",
    bedrooms: 3,
    bathrooms: 3,
    sizeSqm: 180,
    listingType: "SALE",
    rentPrice: null,
    salePrice: 620000,
    currency: "USD",
    city: "Barcelona",
    address: "7 Sunset Row",
    buildingName: "Sunset Row",
    coverImage: picsum("erp-prop-4", 800, 600),
    photoCount: 6,
    featured: false,
    publishedAt: daysAgo(45),
  },
  {
    id: "sample-5",
    slug: "",
    unitNumber: "PH2",
    type: "APARTMENT",
    bedrooms: 3,
    bathrooms: 2,
    sizeSqm: 150,
    listingType: "SALE",
    rentPrice: null,
    salePrice: 890000,
    currency: "USD",
    city: "Valencia",
    address: "199 Oakway Lane",
    buildingName: "The Meridian",
    coverImage: picsum("erp-prop-5", 800, 600),
    photoCount: 7,
    featured: false,
    publishedAt: daysAgo(3),
  },
  {
    id: "sample-6",
    slug: "",
    unitNumber: "Suite 5",
    type: "OFFICE",
    bedrooms: 0,
    bathrooms: 2,
    sizeSqm: 210,
    listingType: "RENT",
    rentPrice: 42000,
    salePrice: null,
    currency: "USD",
    city: "Los Angeles",
    address: "88 Commerce Plaza",
    buildingName: "Commerce Plaza",
    coverImage: picsum("erp-prop-6", 800, 600),
    photoCount: 5,
    featured: false,
    publishedAt: daysAgo(60),
  },
  {
    id: "sample-7",
    slug: "",
    unitNumber: "3",
    type: "RETAIL",
    bedrooms: 0,
    bathrooms: 1,
    sizeSqm: 130,
    listingType: "RENT",
    rentPrice: 31000,
    salePrice: null,
    currency: "USD",
    city: "New York",
    address: "12 Main Street",
    buildingName: "Main Street Row",
    coverImage: picsum("erp-prop-7", 800, 600),
    photoCount: 3,
    featured: false,
    publishedAt: daysAgo(90),
  },
  {
    id: "sample-8",
    slug: "",
    unitNumber: "22",
    type: "APARTMENT",
    bedrooms: 2,
    bathrooms: 1,
    sizeSqm: 88,
    listingType: "RENT",
    rentPrice: 19500,
    salePrice: null,
    currency: "USD",
    city: "Marbella",
    address: "22 Palm Court",
    buildingName: "Palm Court",
    coverImage: picsum("erp-prop-8", 800, 600),
    photoCount: 4,
    featured: false,
    publishedAt: daysAgo(75),
  },
  {
    id: "sample-9",
    slug: "",
    unitNumber: "1",
    type: "VILLA",
    bedrooms: 4,
    bathrooms: 3,
    sizeSqm: 260,
    listingType: "SALE",
    rentPrice: null,
    salePrice: 975000,
    currency: "USD",
    city: "Valencia",
    address: "1 Coastal Way",
    buildingName: "Coastal Villas",
    coverImage: picsum("erp-prop-9", 800, 600),
    photoCount: 6,
    featured: true,
    publishedAt: daysAgo(1),
  },
];

export const SAMPLE_CATEGORIES: {
  type: string;
  count: number;
  image: string;
}[] = [
  {
    type: "APARTMENT",
    count: 17,
    image: picsum("erp-cat-apartment", 480, 360),
  },
  { type: "VILLA", count: 9, image: picsum("erp-cat-villa", 480, 360) },
  { type: "OFFICE", count: 8, image: picsum("erp-cat-office", 480, 360) },
  { type: "STUDIO", count: 6, image: picsum("erp-cat-studio", 480, 360) },
  { type: "TOWNHOUSE", count: 5, image: picsum("erp-cat-townhouse", 480, 360) },
  { type: "RETAIL", count: 4, image: picsum("erp-cat-retail", 480, 360) },
];

export const SAMPLE_AGENTS: TopAgent[] = [
  {
    id: "sample-agent-1",
    name: "Sheldon Jackson",
    image: pravatar("erp-agent-1"),
    companyName: "Meridian Realty",
    listingCount: 24,
  },
  {
    id: "sample-agent-2",
    name: "Priya Nair",
    image: pravatar("erp-agent-2"),
    companyName: "Coastal Homes Group",
    listingCount: 19,
  },
  {
    id: "sample-agent-3",
    name: "Marcus Webb",
    image: pravatar("erp-agent-3"),
    companyName: "Urban Nest Agency",
    listingCount: 16,
  },
  {
    id: "sample-agent-4",
    name: "Elena Torres",
    image: pravatar("erp-agent-4"),
    companyName: "Skyline Properties",
    listingCount: 12,
  },
];

export const SAMPLE_TEAM: { name: string; role: string; image: string }[] = [
  {
    name: "Dana Whitfield",
    role: "Head of Product",
    image: pravatar("erp-team-1"),
  },
  {
    name: "Omar Haddad",
    role: "Customer Success Lead",
    image: pravatar("erp-team-2"),
  },
  {
    name: "Lucia Ferrer",
    role: "Solutions Engineer",
    image: pravatar("erp-team-3"),
  },
  {
    name: "Kenji Sato",
    role: "Head of Partnerships",
    image: pravatar("erp-team-4"),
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

export const SAMPLE_LOCATIONS: {
  city: string;
  count: number;
  image: string;
}[] = [
  {
    city: "Los Angeles",
    count: 14,
    image: picsum("erp-loc-losangeles", 480, 360),
  },
  { city: "New York", count: 11, image: picsum("erp-loc-newyork", 480, 360) },
  { city: "Barcelona", count: 9, image: picsum("erp-loc-barcelona", 480, 360) },
  { city: "Valencia", count: 7, image: picsum("erp-loc-valencia", 480, 360) },
  { city: "Marbella", count: 6, image: picsum("erp-loc-marbella", 480, 360) },
  { city: "Dubai", count: 13, image: picsum("erp-loc-dubai", 480, 360) },
  { city: "London", count: 10, image: picsum("erp-loc-london", 480, 360) },
  { city: "Miami", count: 8, image: picsum("erp-loc-miami", 480, 360) },
];
