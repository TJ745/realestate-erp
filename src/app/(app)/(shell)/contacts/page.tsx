import type { Metadata } from "next";
import { Plus, Users } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { hasPermission, requirePermission } from "@/lib/auth/session";
import { prisma } from "@/lib/db";
import { formatDate } from "@/lib/format";
import { ContactDialog } from "@/modules/crm/components/contact-dialog";
import { ContactsToolbar } from "@/modules/crm/components/contacts-toolbar";
import { CONTACT_TYPES } from "@/modules/crm/schemas";
import type { ContactTypeValue, MemberOption } from "@/modules/crm/types";

export const metadata: Metadata = { title: "Contacts" };

const PAGE_SIZE = 25;

const TYPE_BADGES: Record<ContactTypeValue, string> = {
  BUYER: "Buyer",
  SELLER: "Seller",
  INVESTOR: "Investor",
  LANDLORD: "Landlord",
  TENANT: "Tenant",
  CORPORATE: "Corporate",
};

export default async function ContactsPage({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string;
    type?: string;
    status?: string;
    page?: string;
  }>;
}) {
  const ctx = await requirePermission("contact:view");
  const companyId = ctx.membership.companyId;
  const { q, type, status, page: rawPage } = await searchParams;
  const page = Math.max(1, Number.parseInt(rawPage ?? "1", 10) || 1);

  const typeFilter = CONTACT_TYPES.find((t) => t === type);
  const where = {
    companyId,
    status: (status === "archived" ? "ARCHIVED" : "ACTIVE") as
      | "ARCHIVED"
      | "ACTIVE",
    ...(typeFilter ? { types: { has: typeFilter } } : {}),
    ...(q
      ? {
          OR: [
            { firstName: { contains: q, mode: "insensitive" as const } },
            { lastName: { contains: q, mode: "insensitive" as const } },
            { email: { contains: q, mode: "insensitive" as const } },
            { phone: { contains: q } },
            { organization: { contains: q, mode: "insensitive" as const } },
          ],
        }
      : {}),
  };

  const [contacts, total, membershipRows, branches] = await Promise.all([
    prisma.contact.findMany({
      where,
      include: {
        assignedTo: { select: { name: true } },
        _count: { select: { leads: true } },
      },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
    prisma.contact.count({ where }),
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
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const canCreate = hasPermission(ctx, "contact:create");

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="flex size-10 items-center justify-center rounded-lg bg-cyan-500/10">
            <Users className="size-5 text-cyan-400" />
          </div>
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">Contacts</h1>
            <p className="text-sm text-muted-foreground">
              {total} contact{total === 1 ? "" : "s"}
            </p>
          </div>
        </div>
        {canCreate && (
          <ContactDialog
            members={members}
            branches={branches}
            trigger={
              <Button size="sm">
                <Plus className="size-4" />
                New contact
              </Button>
            }
          />
        )}
      </div>

      <Suspense>
        <ContactsToolbar />
      </Suspense>

      {contacts.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No contacts found"
          description={
            q || typeFilter
              ? "Try adjusting your search or filters."
              : "Add your first buyer, seller, landlord, or tenant."
          }
        />
      ) : (
        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Contact</TableHead>
                <TableHead>City</TableHead>
                <TableHead>Assigned to</TableHead>
                <TableHead>Leads</TableHead>
                <TableHead>Added</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {contacts.map((contact) => (
                <TableRow key={contact.id}>
                  <TableCell>
                    <Link
                      href={`/contacts/${contact.id}`}
                      className="font-medium hover:underline"
                    >
                      {contact.firstName} {contact.lastName}
                    </Link>
                    {contact.organization && (
                      <p className="text-xs text-muted-foreground">
                        {contact.organization}
                      </p>
                    )}
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-wrap gap-1">
                      {contact.types.map((t) => (
                        <Badge key={t} variant="outline">
                          {TYPE_BADGES[t]}
                        </Badge>
                      ))}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="grid text-sm leading-tight">
                      {contact.email && <span>{contact.email}</span>}
                      {contact.phone && (
                        <span className="text-muted-foreground">
                          {contact.phone}
                        </span>
                      )}
                    </div>
                  </TableCell>
                  <TableCell>{contact.city ?? "—"}</TableCell>
                  <TableCell>{contact.assignedTo?.name ?? "—"}</TableCell>
                  <TableCell>{contact._count.leads}</TableCell>
                  <TableCell className="text-muted-foreground">
                    {formatDate(contact.createdAt)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      {totalPages > 1 && (
        <div className="flex items-center justify-end gap-2">
          <span className="text-sm text-muted-foreground">
            Page {page} of {totalPages}
          </span>
          {page > 1 ? (
            <Button variant="outline" size="sm" asChild>
              <Link
                href={{ pathname: "/contacts", query: { q, type, status, page: page - 1 } }}
              >
                Previous
              </Link>
            </Button>
          ) : (
            <Button variant="outline" size="sm" disabled>
              Previous
            </Button>
          )}
          {page < totalPages ? (
            <Button variant="outline" size="sm" asChild>
              <Link
                href={{ pathname: "/contacts", query: { q, type, status, page: page + 1 } }}
              >
                Next
              </Link>
            </Button>
          ) : (
            <Button variant="outline" size="sm" disabled>
              Next
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
