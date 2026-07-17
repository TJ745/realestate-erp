"use client";

import { ChevronLeft, ChevronRight, Star } from "lucide-react";
import Image from "next/image";
import { useState } from "react";

import { Reveal } from "@/components/marketing/reveal";
import { SAMPLE_TESTIMONIALS } from "@/modules/public-site/sample-data";

export function TestimonialsSection() {
  const [index, setIndex] = useState(0);
  const testimonial = SAMPLE_TESTIMONIALS[index];

  function go(direction: 1 | -1) {
    setIndex((i) => (i + direction + SAMPLE_TESTIMONIALS.length) % SAMPLE_TESTIMONIALS.length);
  }

  return (
    <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
      <div className="grid gap-10 lg:grid-cols-2 lg:items-center">
        <Reveal>
          <div className="relative aspect-square overflow-hidden rounded-2xl border shadow-sm lg:aspect-4/5">
            <Image
              key={testimonial.photo}
              src={testimonial.photo}
              alt=""
              fill
              sizes="(max-width: 1024px) 100vw, 50vw"
              className="object-cover"
            />
          </div>
        </Reveal>

        <Reveal delay={100}>
          <div className="relative">
            <p className="text-sm font-semibold text-primary">Testimonials</p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
              Hear from agencies running on Estate ERP
            </h2>

            <div className="mt-6 flex items-center gap-1 text-primary">
              {Array.from({ length: 5 }).map((_, i) => (
                <Star key={i} className="size-4 fill-current" />
              ))}
            </div>
            <p className="mt-4 text-lg text-muted-foreground">
              &ldquo;{testimonial.quote}&rdquo;
            </p>

            <div className="mt-6 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="relative size-12 shrink-0 overflow-hidden rounded-full">
                  <Image src={testimonial.avatar} alt="" fill sizes="48px" className="object-cover" />
                </div>
                <div>
                  <p className="font-semibold">{testimonial.name}</p>
                  <p className="text-sm text-muted-foreground">{testimonial.role}</p>
                </div>
              </div>
              <span className="font-serif text-6xl leading-none text-primary/20 select-none" aria-hidden="true">
                &rdquo;
              </span>
            </div>

            <div className="mt-6 flex items-center gap-2">
              <button
                type="button"
                onClick={() => go(-1)}
                aria-label="Previous testimonial"
                className="flex size-10 items-center justify-center rounded-full bg-card shadow-sm transition-colors hover:bg-primary hover:text-primary-foreground"
              >
                <ChevronLeft className="size-4" />
              </button>
              <button
                type="button"
                onClick={() => go(1)}
                aria-label="Next testimonial"
                className="flex size-10 items-center justify-center rounded-full bg-card shadow-sm transition-colors hover:bg-primary hover:text-primary-foreground"
              >
                <ChevronRight className="size-4" />
              </button>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
