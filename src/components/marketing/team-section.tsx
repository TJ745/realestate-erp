import { Plus } from "lucide-react";
import Image from "next/image";

import { Reveal } from "@/components/marketing/reveal";
import { SAMPLE_TEAM } from "@/modules/public-site/sample-data";

export function TeamSection() {
  return (
    <section className="border-t border-border/60 bg-muted/20">
      <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <Reveal>
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-sm font-semibold text-primary">Our team</p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
              Meet the team behind Estate ERP
            </h2>
          </div>
        </Reveal>
        <div className="mt-10 grid gap-6 grid-cols-2 lg:grid-cols-4">
          {SAMPLE_TEAM.map((member, i) => (
            <Reveal key={member.name} delay={i * 60}>
              <div>
                <div className="relative aspect-3/4 w-full overflow-hidden bg-muted">
                  <Image
                    src={member.image}
                    alt={member.name}
                    fill
                    sizes="(max-width: 640px) 50vw, 25vw"
                    className="object-cover"
                  />
                </div>
                <div className="mt-3 flex items-center justify-between">
                  <div>
                    <p className="font-semibold">{member.name}</p>
                    <p className="text-sm text-muted-foreground">{member.role}</p>
                  </div>
                  <span
                    aria-hidden="true"
                    className="flex size-8 shrink-0 items-center justify-center rounded-full text-primary"
                  >
                    <Plus className="size-4" />
                  </span>
                </div>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
