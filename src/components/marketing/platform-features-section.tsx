import {
  BarChart3,
  Calendar,
  Contact,
  FileText,
  Hammer,
  Landmark,
  Sparkles,
  Users,
} from "lucide-react";

import { Reveal } from "@/components/marketing/reveal";
import { SectionHeading } from "@/components/marketing/section-heading";

const FEATURES = [
  { icon: Contact, title: "CRM & leads", description: "Contacts, kanban pipeline, activity timelines." },
  { icon: Landmark, title: "Properties & leasing", description: "Portfolios, buildings, units, rent schedules." },
  { icon: BarChart3, title: "Sales & commissions", description: "Offer to close, with automatic commission calc." },
  { icon: Hammer, title: "Maintenance & vendors", description: "Ticket workflow from request to invoiced." },
  { icon: FileText, title: "Accounting", description: "Cash-basis income and expense ledger, invoices." },
  { icon: Users, title: "HR & payroll prep", description: "Employees, leave, attendance, payroll." },
  { icon: Calendar, title: "Calendar & documents", description: "Deadlines, viewings, and file management." },
  { icon: Sparkles, title: "AI assistant & automation", description: "Ask questions about your data; automate routine work." },
];

export function PlatformFeaturesSection() {
  return (
    <section id="modules" className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
      <SectionHeading
        eyebrow="Platform"
        title="Everything an agency needs, in one platform"
        description={`${FEATURES.length} core areas, one shared dataset — no exporting to spreadsheets, no syncing between tools.`}
      />
      <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {FEATURES.map((feature, i) => (
          <Reveal key={feature.title} delay={i * 50}>
            <div className="h-full rounded-xl border bg-card p-5 shadow-sm transition-all hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-md">
              <div className="flex size-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <feature.icon className="size-4.5" />
              </div>
              <h3 className="mt-3 font-semibold">{feature.title}</h3>
              <p className="mt-1 text-sm text-muted-foreground">
                {feature.description}
              </p>
            </div>
          </Reveal>
        ))}
      </div>
    </section>
  );
}
