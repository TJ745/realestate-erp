import type { Metadata } from "next";
import { Plus, Target } from "lucide-react";

import { Button } from "@/components/ui/button";
import { hasPermission, requirePermission } from "@/lib/auth/session";
import { prisma } from "@/lib/db";
import { LeadBoard } from "@/modules/crm/components/lead-board";
import { LeadDialog } from "@/modules/crm/components/lead-dialog";
import type {
  ContactOption,
  LeadCardDto,
  MemberOption,
} from "@/modules/crm/types";

export const metadata: Metadata = { title: "Leads" };

export default async function LeadsPage() {
  const ctx = await requirePermission("lead:view");
  const companyId = ctx.membership.companyId;

  const [leads, contactRows, membershipRows] = await Promise.all([
    prisma.lead.findMany({
      where: { companyId },
      include: {
        contact: { select: { firstName: true, lastName: true } },
        assignedTo: { select: { id: true, name: true, image: true } },
      },
      orderBy: { stageChangedAt: "desc" },
      take: 500,
    }),
    prisma.contact.findMany({
      where: { companyId, status: "ACTIVE" },
      select: { id: true, firstName: true, lastName: true },
      orderBy: [{ firstName: "asc" }, { lastName: "asc" }],
      take: 500,
    }),
    prisma.membership.findMany({
      where: { companyId, status: "ACTIVE" },
      select: { user: { select: { id: true, name: true, image: true } } },
    }),
  ]);

  const cards: LeadCardDto[] = leads.map((lead) => ({
    id: lead.id,
    title: lead.title,
    stage: lead.stage,
    priority: lead.priority,
    interest: lead.interest,
    budgetMin: lead.budgetMin ? Number(lead.budgetMin) : null,
    budgetMax: lead.budgetMax ? Number(lead.budgetMax) : null,
    score: lead.score,
    contactId: lead.contactId,
    contactName: `${lead.contact.firstName} ${lead.contact.lastName}`,
    assignedToId: lead.assignedTo?.id ?? null,
    assignedToName: lead.assignedTo?.name ?? null,
    assignedToImage: lead.assignedTo?.image ?? null,
    stageChangedAt: lead.stageChangedAt.toISOString(),
    createdAt: lead.createdAt.toISOString(),
  }));

  const contacts: ContactOption[] = contactRows.map((c) => ({
    id: c.id,
    name: `${c.firstName} ${c.lastName}`,
  }));
  const members: MemberOption[] = membershipRows.map((m) => m.user);

  const open = cards.filter(
    (c) => c.stage !== "WON" && c.stage !== "LOST",
  ).length;

  return (
    <div className="flex h-full flex-col space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="flex size-10 items-center justify-center rounded-lg bg-cyan-500/10">
            <Target className="size-5 text-cyan-400" />
          </div>
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">Leads</h1>
            <p className="text-sm text-muted-foreground">
              {open} open lead{open === 1 ? "" : "s"} in the pipeline
            </p>
          </div>
        </div>
        {hasPermission(ctx, "lead:create") && (
          <LeadDialog
            contacts={contacts}
            members={members}
            trigger={
              <Button size="sm">
                <Plus className="size-4" />
                New lead
              </Button>
            }
          />
        )}
      </div>

      <LeadBoard
        leads={cards}
        currency={ctx.membership.company.currency}
        members={members}
        canUpdate={hasPermission(ctx, "lead:update")}
        canAssign={hasPermission(ctx, "lead:assign")}
      />
    </div>
  );
}
