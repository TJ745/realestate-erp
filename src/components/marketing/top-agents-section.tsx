import { Plus, Users } from "lucide-react";
import Image from "next/image";

import { EmptyState } from "@/components/ui/empty-state";
import { Reveal } from "@/components/marketing/reveal";
import { getTopAgents } from "@/modules/public-site/queries";

export async function TopAgentsSection() {
  const agents = await getTopAgents(4);

  return (
    <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
      <Reveal>
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-sm font-semibold text-primary">Our agents</p>
          <h2 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
            Top listing agents
          </h2>
        </div>
      </Reveal>
      {agents.length > 0 ? (
        <div className="mt-10 grid gap-6 grid-cols-2 lg:grid-cols-4">
          {agents.map((agent, i) => (
            <Reveal key={agent.id} delay={i * 60}>
              <div>
                <div className="relative aspect-3/4 w-full overflow-hidden bg-muted">
                  <Image
                    src={agent.image ?? `https://i.pravatar.cc/300?u=agent-${agent.id}`}
                    alt={agent.name}
                    fill
                    sizes="(max-width: 640px) 50vw, 25vw"
                    className="object-cover"
                  />
                </div>
                <div className="mt-3 flex items-center justify-between">
                  <div>
                    <p className="font-semibold">{agent.name}</p>
                    {agent.companyName && (
                      <p className="text-sm text-muted-foreground">{agent.companyName}</p>
                    )}
                    <p className="text-sm text-primary">
                      {agent.listingCount} listing{agent.listingCount === 1 ? "" : "s"}
                    </p>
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
      ) : (
        <div className="mt-10">
          <EmptyState
            icon={Users}
            title="Not available"
            description="Please assign an agent to a published property to show it here."
          />
        </div>
      )}
    </section>
  );
}
