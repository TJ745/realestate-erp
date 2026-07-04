import type { Metadata } from "next";
import { Plus, Truck } from "lucide-react";

import { Button } from "@/components/ui/button";
import { hasPermission, requirePermission } from "@/lib/auth/session";
import { prisma } from "@/lib/db";
import { VendorDialog } from "@/modules/maintenance/components/vendor-dialog";
import { VendorsTable } from "@/modules/maintenance/components/vendors-table";
import type { VendorRow } from "@/modules/maintenance/types";

export const metadata: Metadata = { title: "Vendors" };

const OPEN_STATUSES = ["APPROVED", "ASSIGNED", "IN_PROGRESS"] as const;

export default async function VendorsPage() {
  const ctx = await requirePermission("vendor:view");
  const companyId = ctx.membership.companyId;

  const vendors = await prisma.vendor.findMany({
    where: { companyId },
    include: {
      tickets: { select: { status: true, vendorRating: true } },
    },
    orderBy: [{ status: "asc" }, { name: "asc" }],
  });

  const rows: VendorRow[] = vendors.map((vendor) => {
    const ratings = vendor.tickets
      .map((t) => t.vendorRating)
      .filter((r): r is number => r !== null);
    return {
      id: vendor.id,
      name: vendor.name,
      category: vendor.category,
      contactPerson: vendor.contactPerson,
      email: vendor.email,
      phone: vendor.phone,
      address: vendor.address,
      taxNumber: vendor.taxNumber,
      status: vendor.status,
      notes: vendor.notes,
      jobCount: vendor.tickets.length,
      openJobs: vendor.tickets.filter((t) =>
        (OPEN_STATUSES as readonly string[]).includes(t.status),
      ).length,
      avgRating:
        ratings.length > 0
          ? ratings.reduce((sum, r) => sum + r, 0) / ratings.length
          : null,
    };
  });

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Vendors</h1>
          <p className="text-sm text-muted-foreground">
            {rows.length} service provider{rows.length === 1 ? "" : "s"} —
            ratings come from closed maintenance jobs
          </p>
        </div>
        {hasPermission(ctx, "vendor:create") && (
          <VendorDialog
            trigger={
              <Button size="sm">
                <Plus className="size-4" />
                New vendor
              </Button>
            }
          />
        )}
      </div>

      {rows.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-md border border-dashed py-16 text-center">
          <Truck className="size-8 text-muted-foreground" />
          <div>
            <p className="font-medium">No vendors yet</p>
            <p className="text-sm text-muted-foreground">
              Add contractors, cleaning, security, electrical, plumbing, and
              HVAC providers.
            </p>
          </div>
        </div>
      ) : (
        <VendorsTable
          vendors={rows}
          canUpdate={hasPermission(ctx, "vendor:update")}
          canDelete={hasPermission(ctx, "vendor:delete")}
        />
      )}
    </div>
  );
}
