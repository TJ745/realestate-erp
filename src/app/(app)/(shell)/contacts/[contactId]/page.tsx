import type { Metadata } from "next";
import { Pencil } from "lucide-react";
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
import { formatDate } from "@/lib/format";
import { ActivityTimeline } from "@/modules/crm/components/activity-timeline";
import { ArchiveContactButton } from "@/modules/crm/components/archive-contact-button";
import { ContactDialog } from "@/modules/crm/components/contact-dialog";
import { InvitePortalButton } from "@/modules/members/components/invite-portal-button";
import type {
  ActivityDto,
  ContactDetailDto,
  MemberOption,
} from "@/modules/crm/types";

export const metadata: Metadata = { title: "Contact" };

function initials(firstName: string, lastName: string): string {
  return `${firstName[0] ?? ""}${lastName[0] ?? ""}`.toUpperCase();
}

const STAGE_LABELS: Record<string, string> = {
  NEW: "New",
  CONTACTED: "Contacted",
  QUALIFIED: "Qualified",
  VIEWING: "Viewing",
  NEGOTIATION: "Negotiation",
  WON: "Won",
  LOST: "Lost",
};

export default async function ContactDetailPage({
  params,
}: {
  params: Promise<{ contactId: string }>;
}) {
  const { contactId } = await params;
  const ctx = await requirePermission("contact:view");
  const companyId = ctx.membership.companyId;

  const contact = await prisma.contact.findFirst({
    where: { id: contactId, companyId },
    include: {
      assignedTo: { select: { id: true, name: true } },
      leads: {
        orderBy: { createdAt: "desc" },
        select: { id: true, title: true, stage: true, createdAt: true },
      },
      activities: {
        orderBy: { createdAt: "desc" },
        take: 100,
        include: { user: { select: { name: true } } },
      },
    },
  });
  if (!contact) notFound();

  const [membershipRows, branches] = await Promise.all([
    prisma.membership.findMany({
      where: { companyId, status: "ACTIVE" },
      select: { user: { select: { id: true, name: true, image: true } } },
    }),
    prisma.branch.findMany({
      where: { companyId, status: "ACTIVE" },
      select: { id: true, name: true },
    }),
  ]);
  const members: MemberOption[] = membershipRows.map((m) => m.user);

  const dto: ContactDetailDto = {
    id: contact.id,
    firstName: contact.firstName,
    lastName: contact.lastName,
    types: contact.types,
    email: contact.email,
    phone: contact.phone,
    whatsapp: contact.whatsapp,
    organization: contact.organization,
    jobTitle: contact.jobTitle,
    nationality: contact.nationality,
    address: contact.address,
    city: contact.city,
    source: contact.source,
    tags: contact.tags,
    status: contact.status,
    assignedToId: contact.assignedToId,
    branchId: contact.branchId,
    createdAt: contact.createdAt.toISOString(),
  };

  const activities: ActivityDto[] = contact.activities.map((a) => ({
    id: a.id,
    type: a.type,
    content: a.content,
    authorName: a.user?.name ?? null,
    dueAt: a.dueAt?.toISOString() ?? null,
    completedAt: a.completedAt?.toISOString() ?? null,
    createdAt: a.createdAt.toISOString(),
  }));

  const canUpdate = hasPermission(ctx, "contact:update");
  const infoRows: [string, string | null][] = [
    ["Email", contact.email],
    ["Phone", contact.phone],
    ["WhatsApp", contact.whatsapp],
    ["Organization", contact.organization],
    ["Job title", contact.jobTitle],
    ["Nationality", contact.nationality],
    ["City", contact.city],
    ["Address", contact.address],
    ["Source", contact.source],
    ["Assigned to", contact.assignedTo?.name ?? null],
    ["Added", formatDate(contact.createdAt)],
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="flex size-11 shrink-0 items-center justify-center rounded-full bg-cyan-500/10 text-sm font-semibold text-cyan-400">
            {initials(contact.firstName, contact.lastName)}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-semibold tracking-tight">
                {contact.firstName} {contact.lastName}
              </h1>
              {contact.status === "ARCHIVED" && (
                <Badge variant="outline">Archived</Badge>
              )}
            </div>
            <div className="mt-1 flex flex-wrap gap-1">
              {contact.types.map((t) => (
                <Badge key={t} variant="secondary">
                  {t.charAt(0) + t.slice(1).toLowerCase()}
                </Badge>
              ))}
              {contact.tags.map((tag) => (
                <Badge key={tag} variant="outline">
                  {tag}
                </Badge>
              ))}
            </div>
          </div>
        </div>
        <div className="flex gap-2">
          {hasPermission(ctx, "member:invite") &&
            contact.email &&
            contact.status === "ACTIVE" && (
              <InvitePortalButton
                contactId={contact.id}
                canOwner={contact.types.some((t) =>
                  ["LANDLORD", "INVESTOR", "CORPORATE"].includes(t),
                )}
                canTenant={contact.types.includes("TENANT")}
              />
            )}
          {hasPermission(ctx, "contact:delete") && (
            <ArchiveContactButton
              contactId={contact.id}
              archived={contact.status === "ARCHIVED"}
            />
          )}
          {canUpdate && (
            <ContactDialog
              contact={dto}
              members={members}
              branches={branches}
              trigger={
                <Button size="sm">
                  <Pencil className="size-4" />
                  Edit
                </Button>
              }
            />
          )}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Details</CardTitle>
            </CardHeader>
            <CardContent>
              <dl className="space-y-2 text-sm">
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

          <Card>
            <CardHeader>
              <CardTitle className="text-base">
                Leads ({contact.leads.length})
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {contact.leads.length === 0 ? (
                <p className="text-sm text-muted-foreground">No leads yet.</p>
              ) : (
                contact.leads.map((lead) => (
                  <Link
                    key={lead.id}
                    href={`/leads/${lead.id}`}
                    className="flex items-center justify-between gap-2 rounded-md border p-2 text-sm transition-colors hover:bg-accent/50"
                  >
                    <span className="truncate font-medium">{lead.title}</span>
                    <Badge variant="outline">
                      {STAGE_LABELS[lead.stage] ?? lead.stage}
                    </Badge>
                  </Link>
                ))
              )}
            </CardContent>
          </Card>
        </div>

        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-base">Activity</CardTitle>
          </CardHeader>
          <CardContent>
            <ActivityTimeline
              activities={activities}
              contactId={contact.id}
              canLog={canUpdate}
            />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
