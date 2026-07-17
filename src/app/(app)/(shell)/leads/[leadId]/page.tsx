import type { Metadata } from "next";
import { Pencil, Target } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { hasPermission, requirePermission } from "@/lib/auth/session";
import { prisma } from "@/lib/db";
import { formatDate, formatMoney } from "@/lib/format";
import { ActivityTimeline } from "@/modules/crm/components/activity-timeline";
import { LeadControls } from "@/modules/crm/components/lead-controls";
import { LeadDialog } from "@/modules/crm/components/lead-dialog";
import type {
  ActivityDto,
  ContactOption,
  LeadDetailDto,
  MemberOption,
} from "@/modules/crm/types";

export const metadata: Metadata = { title: "Lead" };

export default async function LeadDetailPage({
  params,
}: {
  params: Promise<{ leadId: string }>;
}) {
  const { leadId } = await params;
  const ctx = await requirePermission("lead:view");
  const companyId = ctx.membership.companyId;

  const lead = await prisma.lead.findFirst({
    where: { id: leadId, companyId },
    include: {
      contact: {
        select: { id: true, firstName: true, lastName: true, phone: true },
      },
      assignedTo: { select: { id: true, name: true, image: true } },
      activities: {
        orderBy: { createdAt: "desc" },
        take: 100,
        include: { user: { select: { name: true } } },
      },
    },
  });
  if (!lead) notFound();

  const [contactRows, membershipRows] = await Promise.all([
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

  const currency = ctx.membership.company.currency;
  const contacts: ContactOption[] = contactRows.map((c) => ({
    id: c.id,
    name: `${c.firstName} ${c.lastName}`,
  }));
  const members: MemberOption[] = membershipRows.map((m) => m.user);

  const dto: LeadDetailDto = {
    id: lead.id,
    title: lead.title,
    stage: lead.stage,
    priority: lead.priority,
    interest: lead.interest,
    budgetMin: lead.budgetMin ? Number(lead.budgetMin) : null,
    budgetMax: lead.budgetMax ? Number(lead.budgetMax) : null,
    score: lead.score,
    contactId: lead.contact.id,
    contactName: `${lead.contact.firstName} ${lead.contact.lastName}`,
    assignedToId: lead.assignedTo?.id ?? null,
    assignedToName: lead.assignedTo?.name ?? null,
    assignedToImage: lead.assignedTo?.image ?? null,
    stageChangedAt: lead.stageChangedAt.toISOString(),
    createdAt: lead.createdAt.toISOString(),
    source: lead.source,
    expectedCloseDate: lead.expectedCloseDate?.toISOString() ?? null,
    lostReason: lead.lostReason,
    branchId: lead.branchId,
  };

  const activities: ActivityDto[] = lead.activities.map((a) => ({
    id: a.id,
    type: a.type,
    content: a.content,
    authorName: a.user?.name ?? null,
    dueAt: a.dueAt?.toISOString() ?? null,
    completedAt: a.completedAt?.toISOString() ?? null,
    createdAt: a.createdAt.toISOString(),
  }));

  const canUpdate = hasPermission(ctx, "lead:update");
  const infoRows: [string, string | null][] = [
    ["Interest", lead.interest.charAt(0) + lead.interest.slice(1).toLowerCase()],
    ["Priority", lead.priority.charAt(0) + lead.priority.slice(1).toLowerCase()],
    [
      "Budget",
      dto.budgetMin !== null || dto.budgetMax !== null
        ? `${dto.budgetMin !== null ? formatMoney(dto.budgetMin, currency) : "…"} – ${dto.budgetMax !== null ? formatMoney(dto.budgetMax, currency) : "…"}`
        : null,
    ],
    ["Score", lead.score > 0 ? `${lead.score}/100` : null],
    ["Source", lead.source],
    [
      "Expected close",
      lead.expectedCloseDate ? formatDate(lead.expectedCloseDate) : null,
    ],
    ["Lost reason", lead.lostReason],
    ["Created", formatDate(lead.createdAt)],
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-cyan-500/10">
            <Target className="size-4.5 text-cyan-400" />
          </div>
          <div className="space-y-1">
            <h1 className="text-2xl font-semibold tracking-tight">
              {lead.title}
            </h1>
            <p className="text-sm text-muted-foreground">
              Contact:{" "}
              <Link
                href={`/contacts/${lead.contact.id}`}
                className="font-medium text-foreground hover:underline"
              >
                {dto.contactName}
              </Link>
              {lead.contact.phone && ` · ${lead.contact.phone}`}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <LeadControls
            leadId={lead.id}
            stage={lead.stage}
            assignedToId={dto.assignedToId}
            members={members}
            canUpdate={canUpdate}
            canAssign={hasPermission(ctx, "lead:assign")}
          />
          {canUpdate && (
            <LeadDialog
              lead={dto}
              contacts={contacts}
              members={members}
              trigger={
                <Button size="sm" variant="outline">
                  <Pencil className="size-4" />
                  Edit
                </Button>
              }
            />
          )}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Details</CardTitle>
          </CardHeader>
          <CardContent>
            <dl className="space-y-2 text-sm">
              <div className="flex justify-between gap-4">
                <dt className="text-muted-foreground">Stage</dt>
                <dd>
                  <Badge variant="secondary">{lead.stage}</Badge>
                </dd>
              </div>
              {infoRows
                .filter(([, value]) => value)
                .map(([label, value]) => (
                  <div key={label} className="flex justify-between gap-4">
                    <dt className="text-muted-foreground">{label}</dt>
                    <dd className="text-right font-medium">{value}</dd>
                  </div>
                ))}
            </dl>
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-base">Activity</CardTitle>
          </CardHeader>
          <CardContent>
            <ActivityTimeline
              activities={activities}
              leadId={lead.id}
              canLog={canUpdate}
            />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
