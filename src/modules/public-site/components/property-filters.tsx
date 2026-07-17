"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { UNIT_TYPES, LISTING_TYPES } from "@/modules/properties/schemas";

const ANY = "any";

const PRICE_RANGES = [
  { label: "Any price", min: undefined, max: undefined },
  { label: "Under 50,000", min: undefined, max: 50000 },
  { label: "50,000 – 150,000", min: 50000, max: 150000 },
  { label: "150,000 – 500,000", min: 150000, max: 500000 },
  { label: "500,000 – 2,000,000", min: 500000, max: 2000000 },
  { label: "Over 2,000,000", min: 2000000, max: undefined },
] as const;

function enumLabel(value: string): string {
  return value
    .split("_")
    .map((part) => part.charAt(0) + part.slice(1).toLowerCase())
    .join(" ");
}

export function PropertyFilters({ cities }: { cities: string[] }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  function setParam(key: string, value: string | undefined) {
    const params = new URLSearchParams(searchParams);
    if (value && value !== ANY) params.set(key, value);
    else params.delete(key);
    params.delete("page");
    router.push(`${pathname}?${params.toString()}`);
  }

  function setPriceRange(label: string) {
    const range = PRICE_RANGES.find((r) => r.label === label);
    const params = new URLSearchParams(searchParams);
    if (!range || (range.min === undefined && range.max === undefined)) {
      params.delete("minPrice");
      params.delete("maxPrice");
    } else {
      if (range.min !== undefined) params.set("minPrice", String(range.min));
      else params.delete("minPrice");
      if (range.max !== undefined) params.set("maxPrice", String(range.max));
      else params.delete("maxPrice");
    }
    params.delete("page");
    router.push(`${pathname}?${params.toString()}`);
  }

  const currentPriceLabel =
    PRICE_RANGES.find(
      (r) =>
        String(r.min ?? "") === (searchParams.get("minPrice") ?? "") &&
        String(r.max ?? "") === (searchParams.get("maxPrice") ?? ""),
    )?.label ?? PRICE_RANGES[0].label;

  return (
    <div className="flex flex-wrap gap-2">
      <Select
        value={searchParams.get("city") ?? ANY}
        onValueChange={(v) => setParam("city", v)}
      >
        <SelectTrigger className="w-40">
          <SelectValue placeholder="City" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ANY}>Any city</SelectItem>
          {cities.map((city) => (
            <SelectItem key={city} value={city}>
              {city}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Select
        value={searchParams.get("type") ?? ANY}
        onValueChange={(v) => setParam("type", v)}
      >
        <SelectTrigger className="w-40">
          <SelectValue placeholder="Property type" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ANY}>Any type</SelectItem>
          {UNIT_TYPES.map((type) => (
            <SelectItem key={type} value={type}>
              {enumLabel(type)}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Select
        value={searchParams.get("listingType") ?? ANY}
        onValueChange={(v) => setParam("listingType", v)}
      >
        <SelectTrigger className="w-36">
          <SelectValue placeholder="Purpose" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ANY}>Rent or sale</SelectItem>
          {LISTING_TYPES.filter((t) => t !== "NOT_LISTED").map((type) => (
            <SelectItem key={type} value={type}>
              {enumLabel(type)}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Select value={currentPriceLabel} onValueChange={setPriceRange}>
        <SelectTrigger className="w-44">
          <SelectValue placeholder="Price range" />
        </SelectTrigger>
        <SelectContent>
          {PRICE_RANGES.map((range) => (
            <SelectItem key={range.label} value={range.label}>
              {range.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Select
        value={searchParams.get("bedrooms") ?? ANY}
        onValueChange={(v) => setParam("bedrooms", v)}
      >
        <SelectTrigger className="w-32">
          <SelectValue placeholder="Bedrooms" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ANY}>Any beds</SelectItem>
          {[1, 2, 3, 4, 5].map((n) => (
            <SelectItem key={n} value={String(n)}>
              {n}+ beds
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Select
        value={searchParams.get("bathrooms") ?? ANY}
        onValueChange={(v) => setParam("bathrooms", v)}
      >
        <SelectTrigger className="w-32">
          <SelectValue placeholder="Bathrooms" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ANY}>Any baths</SelectItem>
          {[1, 2, 3, 4, 5].map((n) => (
            <SelectItem key={n} value={String(n)}>
              {n}+ baths
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
