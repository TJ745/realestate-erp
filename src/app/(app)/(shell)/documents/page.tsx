import type { Metadata } from "next";
import { FolderOpen, Plus, TriangleAlert } from "lucide-react";
import { Suspense } from "react";

import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { hasPermission, requirePermission } from "@/lib/auth/session";
import { prisma } from "@/lib/db";
import { env } from "@/lib/env";
import { DocumentDialog } from "@/modules/documents/components/document-dialog";
import { DocumentsTable } from "@/modules/documents/components/documents-table";
import { DocumentsToolbar } from "@/modules/documents/components/documents-toolbar";
import { DOCUMENT_CATEGORIES } from "@/modules/documents/schemas";
import type { DocumentRow, LinkOptions } from "@/modules/documents/types";

export const metadata: Metadata = { title: "Documents" };

const EXPIRY_SOON_DAYS = 30;

export default async function DocumentsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; category?: string; expiry?: string }>;
}) {
  const ctx = await requirePermission("document:view");
  const companyId = ctx.membership.companyId;
  const { q, category, expiry } = await searchParams;

  const now = new Date();
  const soonEdge = new Date(
    now.getTime() + EXPIRY_SOON_DAYS * 24 * 60 * 60 * 1000,
  );
  const categoryFilter = DOCUMENT_CATEGORIES.find((c) => c === category);

  const where = {
    companyId,
    ...(categoryFilter ? { category: categoryFilter } : {}),
    ...(expiry === "expired" ? { expiryDate: { lt: now } } : {}),
    ...(expiry === "expiring"
      ? { expiryDate: { gte: now, lte: soonEdge } }
      : {}),
    ...(q
      ? {
          OR: [
            { name: { contains: q, mode: "insensitive" as const } },
            { linkedLabel: { contains: q, mode: "insensitive" as const } },
            { notes: { contains: q, mode: "insensitive" as const } },
          ],
        }
      : {}),
  };

  const [
    documents,
    expiringCount,
    contacts,
    buildings,
    units,
    leases,
    sales,
    tickets,
    employees,
  ] = await Promise.all([
    prisma.document.findMany({
      where,
      include: { uploadedBy: { select: { name: true } } },
      orderBy: { createdAt: "desc" },
      take: 200,
    }),
    prisma.document.count({
      where: { companyId, expiryDate: { gte: now, lte: soonEdge } },
    }),
    prisma.contact.findMany({
      where: { companyId, status: "ACTIVE" },
      select: { id: true, firstName: true, lastName: true },
      orderBy: { firstName: "asc" },
      take: 500,
    }),
    prisma.building.findMany({
      where: { companyId },
      select: { id: true, name: true },
      orderBy: { name: "asc" },
      take: 500,
    }),
    prisma.unit.findMany({
      where: { companyId },
      select: {
        id: true,
        unitNumber: true,
        building: { select: { name: true } },
      },
      orderBy: [{ building: { name: "asc" } }, { unitNumber: "asc" }],
      take: 500,
    }),
    prisma.lease.findMany({
      where: { companyId },
      select: { id: true, leaseNumber: true },
      orderBy: { createdAt: "desc" },
      take: 200,
    }),
    prisma.sale.findMany({
      where: { companyId },
      select: { id: true, saleNumber: true },
      orderBy: { createdAt: "desc" },
      take: 200,
    }),
    prisma.maintenanceTicket.findMany({
      where: { companyId },
      select: { id: true, ticketNumber: true, title: true },
      orderBy: { createdAt: "desc" },
      take: 200,
    }),
    prisma.employee.findMany({
      where: { companyId },
      select: { id: true, firstName: true, lastName: true },
      orderBy: { firstName: "asc" },
      take: 500,
    }),
  ]);

  const rows: DocumentRow[] = documents.map((doc) => ({
    id: doc.id,
    name: doc.name,
    category: doc.category,
    fileKey: doc.fileKey,
    fileUrl: doc.fileUrl,
    fileType: doc.fileType,
    fileSize: doc.fileSize,
    expiryDate: doc.expiryDate?.toISOString() ?? null,
    linkedType: doc.linkedType,
    linkedId: doc.linkedId,
    linkedLabel: doc.linkedLabel,
    notes: doc.notes,
    uploadedByName: doc.uploadedBy?.name ?? null,
    createdAt: doc.createdAt.toISOString(),
    isExpired: Boolean(doc.expiryDate && doc.expiryDate < now),
    expiresSoon: Boolean(
      doc.expiryDate && doc.expiryDate >= now && doc.expiryDate <= soonEdge,
    ),
  }));

  const linkOptions: LinkOptions = {
    CONTACT: contacts.map((c) => ({
      id: c.id,
      label: `${c.firstName} ${c.lastName}`,
    })),
    BUILDING: buildings.map((b) => ({ id: b.id, label: b.name })),
    UNIT: units.map((u) => ({
      id: u.id,
      label: `${u.building.name} · ${u.unitNumber}`,
    })),
    LEASE: leases.map((l) => ({ id: l.id, label: l.leaseNumber })),
    SALE: sales.map((s) => ({ id: s.id, label: s.saleNumber })),
    TICKET: tickets.map((t) => ({
      id: t.id,
      label: `${t.ticketNumber} · ${t.title}`,
    })),
    EMPLOYEE: employees.map((e) => ({
      id: e.id,
      label: `${e.firstName} ${e.lastName}`,
    })),
  };

  const uploadsEnabled = Boolean(env.UPLOADTHING_TOKEN);
  const canUpload = hasPermission(ctx, "document:upload");

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="flex size-10 items-center justify-center rounded-lg bg-slate-500/10">
            <FolderOpen className="size-5 text-slate-400" />
          </div>
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">
              Documents
            </h1>
            <p className="text-sm text-muted-foreground">
              Contracts, IDs, deeds, cheques, and licenses
              {expiringCount > 0 &&
                ` · ${expiringCount} expiring within ${EXPIRY_SOON_DAYS} days`}
            </p>
          </div>
        </div>
        {canUpload && uploadsEnabled && (
          <DocumentDialog
            linkOptions={linkOptions}
            trigger={
              <Button size="sm">
                <Plus className="size-4" />
                Upload document
              </Button>
            }
          />
        )}
      </div>

      {!uploadsEnabled && (
        <div className="flex items-center gap-2 rounded-md border border-amber-400/40 p-3 text-sm">
          <TriangleAlert className="size-4 shrink-0 text-amber-400" />
          <span>
            File storage isn&apos;t configured — set{" "}
            <code className="font-mono text-xs">UPLOADTHING_TOKEN</code> in{" "}
            <code className="font-mono text-xs">.env</code> (free at
            uploadthing.com) and restart to enable uploads.
          </span>
        </div>
      )}

      <Suspense>
        <DocumentsToolbar />
      </Suspense>

      {rows.length === 0 ? (
        <EmptyState
          icon={FolderOpen}
          title="No documents found"
          description={
            q || category || expiry
              ? "Try adjusting your search or filters."
              : "Upload contracts, IDs, title deeds, cheques, and licenses."
          }
        />
      ) : (
        <DocumentsTable
          documents={rows}
          linkOptions={linkOptions}
          canUpdate={hasPermission(ctx, "document:update")}
          canDelete={hasPermission(ctx, "document:delete")}
        />
      )}
    </div>
  );
}
