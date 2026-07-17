import type { Metadata } from "next";
import {
  BarChart3,
  Bell,
  Calendar,
  Contact,
  FileText,
  Hammer,
  Landmark,
  Layers,
  Shield,
  Sparkles,
  Upload,
  Users,
} from "lucide-react";

import { Reveal } from "@/components/marketing/reveal";
import { SectionHeading } from "@/components/marketing/section-heading";

export const metadata: Metadata = {
  title: "Features",
  description:
    "CRM, leasing, sales, maintenance, accounting, HR, and a public listing site — every module real estate agencies need.",
};

const MODULES = [
  {
    icon: Contact,
    title: "CRM & lead management",
    description:
      "Contacts, a drag-and-drop lead pipeline, and a unified activity timeline across calls, notes, emails, and viewings.",
  },
  {
    icon: Landmark,
    title: "Property management",
    description:
      "Portfolios, buildings, floors, and units — with owner and agent assignment at every level.",
  },
  {
    icon: Layers,
    title: "Leasing",
    description:
      "Full lease lifecycle from draft to active to renewal, with automatic rent schedules and overdue tracking.",
  },
  {
    icon: BarChart3,
    title: "Sales pipeline",
    description:
      "Offer through negotiation to completion, with automatic commission calculation and ownership transfer.",
  },
  {
    icon: Hammer,
    title: "Maintenance & vendors",
    description:
      "A structured ticket workflow — request, approve, assign, complete, invoice, close — with vendor ratings.",
  },
  {
    icon: FileText,
    title: "Accounting",
    description:
      "A cash-basis ledger derived from real payments and invoices — no double entry, no reconciliation drift.",
  },
  {
    icon: Users,
    title: "HR & payroll prep",
    description:
      "Employees, leave requests, daily attendance, and payroll preparation with automatic deduction calculation.",
  },
  {
    icon: Upload,
    title: "Documents",
    description:
      "A shared file library with expiry tracking, linked to any contact, unit, lease, or ticket.",
  },
  {
    icon: Calendar,
    title: "Calendar",
    description:
      "One calendar combining manual events with automatically derived deadlines — lease expiries, rent due dates, and more.",
  },
  {
    icon: Bell,
    title: "Real-time notifications",
    description:
      "Assignment and status-change alerts delivered live, with a full history for anything you missed.",
  },
  {
    icon: Sparkles,
    title: "AI assistant & automation",
    description:
      "Ask questions about your own data in plain language, and automate round-robin lead assignment, rent receipts, and renewal reminders.",
  },
  {
    icon: Shield,
    title: "Roles, permissions & portals",
    description:
      "Fully customizable per-company roles, audit logging on every mutation, and dedicated portals for owners, tenants, and vendors.",
  },
];

export default function FeaturesPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
      <SectionHeading
        as="h1"
        eyebrow="Features"
        title="One platform, every part of the business"
        description={`${MODULES.length} modules built specifically for real estate agencies, sharing one dataset — so nothing has to be entered twice.`}
      />
      <div className="mt-16 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {MODULES.map((module, i) => (
          <Reveal key={module.title} delay={(i % 6) * 60}>
            <div className="h-full rounded-xl border bg-card p-6 shadow-sm transition-all hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-md">
              <div className="flex size-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <module.icon className="size-5" />
              </div>
              <h2 className="mt-4 font-semibold">{module.title}</h2>
              <p className="mt-2 text-sm text-muted-foreground">
                {module.description}
              </p>
            </div>
          </Reveal>
        ))}
      </div>
    </div>
  );
}
