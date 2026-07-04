import type { Metadata } from "next";
import { ArrowLeft, Pencil } from "lucide-react";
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
import { BuildingDialog } from "@/modules/properties/components/building-dialog";
import { DeleteBuildingButton } from "@/modules/properties/components/delete-building-button";
import { FloorsCard } from "@/modules/properties/components/floors-card";
import { UnitsTable } from "@/modules/properties/components/units-table";
import type {
  BuildingDetailDto,
  FloorDto,
  UnitRow,
} from "@/modules/properties/types";

export const metadata: Metadata = { title: "Building" };

export default async function BuildingDetailPage({
  params,
}: {
  params: Promise<{ buildingId: string }>;
}) {
  const { buildingId } = await params;
  const ctx = await requirePermission("property:view");
  const companyId = ctx.membership.companyId;

  const building = await prisma.building.findFirst({
    where: { id: buildingId, companyId },
    include: {
      portfolio: { select: { name: true } },
      branch: { select: { name: true } },
      owner: { select: { id: true, firstName: true, lastName: true } },
      agent: { select: { id: true, name: true } },
      floors: {
        orderBy: { number: "asc" },
        include: { _count: { select: { units: true } } },
      },
      units: {
        orderBy: [{ floor: { number: "asc" } }, { unitNumber: "asc" }],
        include: {
          floor: { select: { number: true } },
          owner: { select: { firstName: true, lastName: true } },
          agent: { select: { name: true } },
        },
      },
    },
  });
  if (!building) notFound();

  const [portfolioRows, branchRows, contactRows, membershipRows] =
    await Promise.all([
      prisma.portfolio.findMany({
        where: { companyId },
        select: { id: true, name: true },
        orderBy: { name: "asc" },
      }),
      prisma.branch.findMany({
        where: { companyId, status: "ACTIVE" },
        select: { id: true, name: true },
      }),
      prisma.contact.findMany({
        where: { companyId, status: "ACTIVE" },
        select: { id: true, firstName: true, lastName: true },
        orderBy: [{ firstName: "asc" }],
        take: 500,
      }),
      prisma.membership.findMany({
        where: { companyId, status: "ACTIVE" },
        select: { user: { select: { id: true, name: true } } },
      }),
    ]);

  const owners = contactRows.map((c) => ({
    id: c.id,
    name: `${c.firstName} ${c.lastName}`,
  }));
  const agents = membershipRows.map((m) => m.user);

  const dto: BuildingDetailDto = {
    id: building.id,
    name: building.name,
    code: building.code,
    portfolioId: building.portfolioId,
    branchId: building.branchId,
    address: building.address,
    city: building.city,
    country: building.country,
    latitude: building.latitude ? Number(building.latitude) : null,
    longitude: building.longitude ? Number(building.longitude) : null,
    yearBuilt: building.yearBuilt,
    amenities: building.amenities,
    description: building.description,
    ownerId: building.ownerId,
    agentId: building.agentId,
  };

  const floors: FloorDto[] = building.floors.map((f) => ({
    id: f.id,
    number: f.number,
    name: f.name,
    unitCount: f._count.units,
  }));

  const units: UnitRow[] = building.units.map((u) => ({
    id: u.id,
    buildingId: u.buildingId,
    floorId: u.floorId,
    floorNumber: u.floor?.number ?? null,
    unitNumber: u.unitNumber,
    type: u.type,
    bedrooms: u.bedrooms,
    bathrooms: u.bathrooms,
    sizeSqm: u.sizeSqm ? Number(u.sizeSqm) : null,
    furnishing: u.furnishing,
    status: u.status,
    listingType: u.listingType,
    rentPrice: u.rentPrice ? Number(u.rentPrice) : null,
    salePrice: u.salePrice ? Number(u.salePrice) : null,
    amenities: u.amenities,
    description: u.description,
    ownerId: u.ownerId,
    ownerName: u.owner ? `${u.owner.firstName} ${u.owner.lastName}` : null,
    agentId: u.agentId,
    agentName: u.agent?.name ?? null,
  }));

  const canUpdate = hasPermission(ctx, "property:update");
  const occupied = units.filter((u) => u.status === "OCCUPIED").length;
  const available = units.filter((u) => u.status === "AVAILABLE").length;

  const infoRows: [string, string | null][] = [
    ["Portfolio", building.portfolio?.name ?? null],
    ["Branch", building.branch?.name ?? null],
    [
      "Location",
      [building.address, building.city, building.country]
        .filter(Boolean)
        .join(", ") || null,
    ],
    [
      "GPS",
      dto.latitude !== null && dto.longitude !== null
        ? `${dto.latitude}, ${dto.longitude}`
        : null,
    ],
    ["Year built", building.yearBuilt?.toString() ?? null],
    [
      "Owner",
      building.owner
        ? `${building.owner.firstName} ${building.owner.lastName}`
        : null,
    ],
    ["Managing agent", building.agent?.name ?? null],
    [
      "Occupancy",
      units.length > 0
        ? `${occupied}/${units.length} occupied · ${available} available`
        : null,
    ],
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Link
            href="/properties"
            className="mb-1 flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="size-3.5" />
            Properties
          </Link>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-semibold tracking-tight">
              {building.name}
            </h1>
            {building.code && (
              <Badge variant="outline" className="font-mono">
                {building.code}
              </Badge>
            )}
          </div>
        </div>
        <div className="flex gap-2">
          {hasPermission(ctx, "property:delete") && (
            <DeleteBuildingButton
              buildingId={building.id}
              buildingName={building.name}
            />
          )}
          {canUpdate && (
            <BuildingDialog
              building={dto}
              portfolios={portfolioRows}
              branches={branchRows}
              owners={owners}
              agents={agents}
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
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Details</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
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
            {building.amenities.length > 0 && (
              <div className="flex flex-wrap gap-1">
                {building.amenities.map((amenity) => (
                  <Badge key={amenity} variant="secondary">
                    {amenity}
                  </Badge>
                ))}
              </div>
            )}
            {building.description && (
              <p className="text-sm text-muted-foreground">
                {building.description}
              </p>
            )}
          </CardContent>
        </Card>

        <div className="space-y-6 lg:col-span-2">
          <FloorsCard
            buildingId={building.id}
            floors={floors}
            canUpdate={canUpdate}
          />
          <UnitsTable
            buildingId={building.id}
            units={units}
            floors={floors}
            owners={owners}
            agents={agents}
            currency={ctx.membership.company.currency}
            canCreate={hasPermission(ctx, "unit:create")}
            canUpdate={hasPermission(ctx, "unit:update")}
            canDelete={hasPermission(ctx, "unit:delete")}
          />
        </div>
      </div>
    </div>
  );
}
