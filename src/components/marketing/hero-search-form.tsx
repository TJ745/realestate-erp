"use client";

import { ArrowRight } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export function HeroSearchForm() {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [purpose, setPurpose] = useState("any");

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    const params = new URLSearchParams();
    if (q) params.set("q", q);
    if (purpose !== "any") params.set("listingType", purpose);
    router.push(`/pproperties${params.toString() ? `?${params}` : ""}`);
  }

  return (
    <form
      onSubmit={handleSearch}
      className="flex items-center gap-1 rounded-full border bg-card p-1.5 shadow-lg"
    >
      <Input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Search by city, building, or keyword…"
        className="h-10 flex-1 rounded-full border-none bg-transparent shadow-none focus-visible:ring-0"
      />
      <Select value={purpose} onValueChange={setPurpose}>
        <SelectTrigger className="hidden h-10 w-36 rounded-full border-none bg-transparent shadow-none sm:flex">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="any">Rent or sale</SelectItem>
          <SelectItem value="RENT">For rent</SelectItem>
          <SelectItem value="SALE">For sale</SelectItem>
        </SelectContent>
      </Select>
      <Button
        type="submit"
        size="icon"
        className="size-10 shrink-0 rounded-full"
        aria-label="Search"
      >
        <ArrowRight className="size-4" />
      </Button>
    </form>
  );
}
