"use client";

import { ArrowRight } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { Reveal } from "@/components/marketing/reveal";

export function CtaSection() {
  const router = useRouter();
  const [q, setQ] = useState("");

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const params = new URLSearchParams();
    if (q) params.set("q", q);
    router.push(`/pproperties${params.toString() ? `?${params}` : ""}`);
  }

  return (
    <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
      <Reveal>
        <div className="overflow-hidden rounded-2xl bg-primary px-8 py-12 sm:px-12 sm:py-14">
          <div className="flex flex-col gap-8 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-xl">
              <h2 className="text-3xl font-bold tracking-tight text-primary-foreground sm:text-4xl">
                Ready to run your agency on one platform?
              </h2>
              <p className="mt-3 text-primary-foreground/85">
                Set up your company in minutes and start publishing listings
                the same day.
              </p>
            </div>
            <form
              onSubmit={handleSubmit}
              className="flex w-full flex-col gap-3 sm:flex-row lg:w-auto"
            >
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search by city or keyword"
                className="h-12 flex-1 rounded-full border-none bg-white/20 px-5 text-sm text-primary-foreground placeholder:text-primary-foreground/70 outline-none focus-visible:ring-2 focus-visible:ring-white/50 sm:w-64"
              />
              <button
                type="submit"
                className="flex h-12 shrink-0 items-center justify-center gap-1.5 rounded-full bg-white px-6 text-sm font-semibold text-primary transition-colors hover:bg-white/90"
              >
                Search now
                <ArrowRight className="size-4" />
              </button>
            </form>
          </div>
        </div>
      </Reveal>
    </section>
  );
}
