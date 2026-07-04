import type { Metadata } from "next";
import { Building, DoorOpen, KeyRound, Plus } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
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
import { BuildingDialog } from "@/modules/properties/components/building-dialog";
import { PortfolioManager } from "@/modules/properties/components/portfolio-manager";
import { PropertiesToolbar } from "@/modules/properties/components/properties-toolbar";
import type {
  BuildingListRow,
  PortfolioOption,
} from "@/modules/properties/types";

export const metadata: Metadata = { title: "Properties" };

const PAGE_SIZE = 25;

export default async function PropertiesPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; portfolio?: string; page?: string }>;
}) {
  const ctx = await requirePermission("property:view");
  const companyId = ctx.membership.companyId;
  const { q, portfolio, page: rawPage } = await searchParams;
  const page = Math.max(1, Number.parseInt(rawPage ?? "1", 10) || 1);

  const where = {
    companyId,
    ...(portfolio ? { portfolioId: portfolio } : {}),
    ...(q
      ? {
          OR: [
            { name: { contains: q, mode: "insensitive" as const } },
            { code: { contains: q, mode: "insensitive" as const } },
            { city: { contains: q, mode: "insensitive" as const } },
            { address: { contains: q, mode: "insensitive" as const } },
          ],
        }
      : {}),
  };

  const [
    buildings,
    total,
    portfolioRows,
    unitsByStatus,
    branchRows,
    contactRows,
    membershipRows,
  ] = await Promise.all([
    prisma.building.findMany({
      where,
      include: {
        portfolio: { select: { name: true } },
        agent: { select: { name: true } },
        _count: { select: { units: true } },
      },
      orderBy: { name: "asc" },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
    prisma.building.count({ where }),
    prisma.portfolio.findMany({
      where: { companyId },
      include: { _count: { select: { buildings: true } } },
      orderBy: { name: "asc" },
    }),
    prisma.unit.groupBy({
      by: ["buildingId", "status"],
      where: { companyId },
      _count: true,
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

  const statusFor = (buildingId: string, status: string) =>
    unitsByStatus.find((u) => u.buildingId === buildingId && u.status === status)
      ?._count ?? 0;

  const rows: BuildingListRow[] = buildings.map((b) => ({
    id: b.id,
    name: b.name,
    code: b.code,
    portfolioName: b.portfolio?.name ?? null,
    city: b.city,
    address: b.address,
    agentName: b.agent?.name ?? null,
    unitCount: b._count.units,
    availableUnits: statusFor(b.id, "AVAILABLE"),
    occupiedUnits: statusFor(b.id, "OCCUPIED"),
  }));

  const portfolios: PortfolioOption[] = portfolioRows.map((p) => ({
    id: p.id,
    name: p.name,
    buildingCount: p._count.buildings,
  }));
  const owners = contactRows.map((c) => ({
    id: c.id,
    name: `${c.firstName} ${c.lastName}`,
  }));
  const agents = membershipRows.map((m) => m.user);

  const totalUnits = unitsByStatus.reduce((sum, u) => sum + u._count, 0);
  const totalAvailable = unitsByStatus
    .filter((u) => u.status === "AVAILABLE")
    .reduce((sum, u) => sum + u._count, 0);
  const totalOccupied = unitsByStatus
    .filter((u) => u.status === "OCCUPIED")
    .reduce((sum, u) => sum + u._count, 0);

  const stats = [
    { title: "Buildings", value: total, icon: Building },
    { title: "Units", value: totalUnits, icon: DoorOpen },
    {
      title: "Occupancy",
      value:
        totalUnits > 0
          ? `${Math.round((totalOccupied / totalUnits) * 100)}%`
          : "—",
      icon: KeyRound,
      hint: `${totalAvailable} available`,
    },
  ];

  const canCreate = hasPermission(ctx, "property:create");
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Properties</h1>
          <p className="text-sm text-muted-foreground">
            Portfolios, buildings, and units
          </p>
        </div>
        <div className="flex gap-2">
          <PortfolioManager
            portfolios={portfolios}
            canCreate={canCreate}
            canUpdate={hasPermission(ctx, "property:update")}
            canDelete={hasPermission(ctx, "property:delete")}
          />
          {canCreate && (
            <BuildingDialog
              portfolios={portfolios}
              branches={branchRows}
              owners={owners}
              agents={agents}
              trigger={
                <Button size="sm">
                  <Plus className="size-4" />
                  New building
                </Button>
              }
            />
          )}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        {stats.map((stat) => (
          <Card key={stat.title}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                {stat.title}
              </CardTitle>
              <stat.icon className="size-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-semibold">{stat.value}</div>
              {"hint" in stat && stat.hint && (
                <p className="text-xs text-muted-foreground">{stat.hint}</p>
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      <Suspense>
        <PropertiesToolbar portfolios={portfolios} />
      </Suspense>

      {rows.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-md border border-dashed py-16 text-center">
          <Building className="size-8 text-muted-foreground" />
          <div>
            <p className="font-medium">No buildings found</p>
            <p className="text-sm text-muted-foreground">
              {q || portfolio
                ? "Try adjusting your search or filters."
                : "Add your first building to start tracking units."}
            </p>
          </div>
        </div>
      ) : (
        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Building</TableHead>
                <TableHead>Portfolio</TableHead>
                <TableHead>Location</TableHead>
                <TableHead>Agent</TableHead>
                <TableHead className="text-right">Units</TableHead>
                <TableHead className="text-right">Available</TableHead>
                <TableHead className="text-right">Occupied</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((row) => (
                <TableRow key={row.id}>
                  <TableCell>
                    <Link
                      href={`/properties/${row.id}`}
                      className="font-medium hover:underline"
                    >
                      {row.name}
                    </Link>
                    {row.code && (
                      <span className="ml-2 font-mono text-xs text-muted-foreground">
                        {row.code}
                      </span>
                    )}
                  </TableCell>
                  <TableCell>{row.portfolioName ?? "—"}</TableCell>
                  <TableCell className="text-muted-foreground">
                    {[row.address, row.city].filter(Boolean).join(", ") || "—"}
                  </TableCell>
                  <TableCell>{row.agentName ?? "—"}</TableCell>
                  <TableCell className="text-right">{row.unitCount}</TableCell>
                  <TableCell className="text-right">
                    {row.availableUnits}
                  </TableCell>
                  <TableCell className="text-right">
                    {row.occupiedUnits}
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
                href={{
                  pathname: "/properties",
                  query: { q, portfolio, page: page - 1 },
                }}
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
                href={{
                  pathname: "/properties",
                  query: { q, portfolio, page: page + 1 },
                }}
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
