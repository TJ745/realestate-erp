"use client";

import {
  DoorOpen,
  ImagePlus,
  MoreHorizontal,
  Pencil,
  Plus,
  Star,
  Trash2,
  Upload,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";
import { formatMoney } from "@/lib/format";
import {
  deleteUnit,
  publishUnit,
  setUnitFeatured,
  setUnitStatus,
  unpublishUnit,
} from "@/modules/properties/actions";
import {
  UNIT_STATUSES,
  type UnitStatusValue,
} from "@/modules/properties/schemas";
import { UnitDialog } from "@/modules/properties/components/unit-dialog";
import { UnitPhotosDialog } from "@/modules/properties/components/unit-photos-dialog";
import type { FloorDto, UnitRow } from "@/modules/properties/types";

const STATUS_STYLES: Record<UnitStatusValue, string> = {
  AVAILABLE: "text-emerald-400 border-emerald-400/40",
  RESERVED: "text-amber-400 border-amber-400/40",
  OCCUPIED: "text-sky-400 border-sky-400/40",
  MAINTENANCE: "text-orange-400 border-orange-400/40",
  OFFLINE: "text-muted-foreground",
};

function enumLabel(value: string): string {
  return value
    .split("_")
    .map((part) => part.charAt(0) + part.slice(1).toLowerCase())
    .join(" ");
}

type Option = { id: string; name: string };

export function UnitsTable({
  buildingId,
  units,
  floors,
  owners,
  agents,
  photosByUnit,
  currency,
  canCreate,
  canUpdate,
  canDelete,
  canPublish,
  canUpload,
}: {
  buildingId: string;
  units: UnitRow[];
  floors: FloorDto[];
  owners: Option[];
  agents: Option[];
  photosByUnit: Record<string, { id: string; url: string; name: string }[]>;
  currency: string;
  canCreate: boolean;
  canUpdate: boolean;
  canDelete: boolean;
  canPublish: boolean;
  canUpload: boolean;
}) {
  const router = useRouter();
  const [deleting, setDeleting] = useState<UnitRow | null>(null);
  const [busy, setBusy] = useState(false);
  const [publishBusyId, setPublishBusyId] = useState<string | null>(null);

  async function handleStatus(unit: UnitRow, status: UnitStatusValue) {
    const result = await setUnitStatus({ id: unit.id, status });
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    router.refresh();
  }

  async function handlePublishToggle(unit: UnitRow) {
    setPublishBusyId(unit.id);
    const result = unit.isPublished
      ? await unpublishUnit({ id: unit.id })
      : await publishUnit({ id: unit.id });
    setPublishBusyId(null);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    toast.success(unit.isPublished ? "Unpublished." : "Published to website.");
    router.refresh();
  }

  async function handleFeaturedToggle(unit: UnitRow) {
    setPublishBusyId(unit.id);
    const result = await setUnitFeatured({
      id: unit.id,
      featured: !unit.featured,
    });
    setPublishBusyId(null);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    router.refresh();
  }

  async function confirmDelete() {
    if (!deleting) return;
    setBusy(true);
    const result = await deleteUnit({ id: deleting.id });
    setBusy(false);
    setDeleting(null);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    toast.success("Unit deleted.");
    router.refresh();
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="flex items-center gap-2 text-base font-semibold">
          <DoorOpen className="size-4 text-emerald-400" />
          Units ({units.length})
        </h2>
        {canCreate && (
          <UnitDialog
            buildingId={buildingId}
            floors={floors}
            owners={owners}
            agents={agents}
            trigger={
              <Button size="sm">
                <Plus className="size-4" />
                New unit
              </Button>
            }
          />
        )}
      </div>

      {units.length === 0 ? (
        <EmptyState
          icon={DoorOpen}
          title="No units yet"
          description="Add the first one."
          className="py-12"
        />
      ) : (
        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Unit</TableHead>
                <TableHead>Floor</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Beds / Baths</TableHead>
                <TableHead>Size</TableHead>
                <TableHead>Pricing</TableHead>
                <TableHead>Status</TableHead>
                {(canUpdate || canDelete || canPublish || canUpload) && (
                  <TableHead className="w-12" />
                )}
              </TableRow>
            </TableHeader>
            <TableBody>
              {units.map((unit) => (
                <TableRow key={unit.id}>
                  <TableCell className="font-medium">
                    <div className="flex items-center gap-1.5">
                      {unit.unitNumber}
                      {unit.isPublished && (
                        <Badge
                          variant="outline"
                          className="text-emerald-400 border-emerald-400/40"
                        >
                          Live
                        </Badge>
                      )}
                      {unit.featured && (
                        <Star className="size-3.5 fill-amber-400 text-amber-400" />
                      )}
                    </div>
                    {unit.agentName && (
                      <p className="text-xs text-muted-foreground">
                        {unit.agentName}
                      </p>
                    )}
                  </TableCell>
                  <TableCell>
                    {unit.floorNumber !== null ? unit.floorNumber : "—"}
                  </TableCell>
                  <TableCell>{enumLabel(unit.type)}</TableCell>
                  <TableCell>
                    {unit.bedrooms} / {unit.bathrooms}
                  </TableCell>
                  <TableCell>
                    {unit.sizeSqm !== null ? `${unit.sizeSqm} m²` : "—"}
                  </TableCell>
                  <TableCell>
                    <div className="grid text-sm leading-tight">
                      {unit.rentPrice !== null && (
                        <span>
                          {formatMoney(unit.rentPrice, currency)}
                          <span className="text-xs text-muted-foreground">
                            /yr
                          </span>
                        </span>
                      )}
                      {unit.salePrice !== null && (
                        <span className="text-muted-foreground">
                          {formatMoney(unit.salePrice, currency)}
                        </span>
                      )}
                      {unit.rentPrice === null &&
                        unit.salePrice === null &&
                        "—"}
                    </div>
                  </TableCell>
                  <TableCell>
                    {canUpdate ? (
                      <Select
                        value={unit.status}
                        onValueChange={(v) =>
                          handleStatus(unit, v as UnitStatusValue)
                        }
                      >
                        <SelectTrigger
                          size="sm"
                          className={cn("w-36", STATUS_STYLES[unit.status])}
                        >
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {UNIT_STATUSES.map((status) => (
                            <SelectItem key={status} value={status}>
                              {enumLabel(status)}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    ) : (
                      <Badge
                        variant="outline"
                        className={STATUS_STYLES[unit.status]}
                      >
                        {enumLabel(unit.status)}
                      </Badge>
                    )}
                  </TableCell>
                  {(canUpdate || canDelete || canPublish || canUpload) && (
                    <TableCell>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="size-8"
                            disabled={publishBusyId === unit.id}
                          >
                            <MoreHorizontal className="size-4" />
                            <span className="sr-only">Unit actions</span>
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          {canUpdate && (
                            <UnitDialog
                              buildingId={buildingId}
                              unit={unit}
                              floors={floors}
                              owners={owners}
                              agents={agents}
                              trigger={
                                <DropdownMenuItem
                                  onSelect={(e) => e.preventDefault()}
                                >
                                  <Pencil className="size-4" />
                                  Edit
                                </DropdownMenuItem>
                              }
                            />
                          )}
                          {canUpload && (
                            <UnitPhotosDialog
                              unitId={unit.id}
                              unitNumber={unit.unitNumber}
                              photos={photosByUnit[unit.id] ?? []}
                              canUpload={canUpload}
                              canDelete={canDelete}
                              trigger={
                                <DropdownMenuItem
                                  onSelect={(e) => e.preventDefault()}
                                >
                                  <ImagePlus className="size-4" />
                                  Manage photos
                                </DropdownMenuItem>
                              }
                            />
                          )}
                          {canPublish && (
                            <DropdownMenuItem
                              onSelect={() => handlePublishToggle(unit)}
                            >
                              <Upload className="size-4" />
                              {unit.isPublished
                                ? "Unpublish"
                                : "Publish to website"}
                            </DropdownMenuItem>
                          )}
                          {canPublish && unit.isPublished && (
                            <DropdownMenuItem
                              onSelect={() => handleFeaturedToggle(unit)}
                            >
                              <Star className="size-4" />
                              {unit.featured
                                ? "Remove from featured"
                                : "Mark as featured"}
                            </DropdownMenuItem>
                          )}
                          {canDelete && (
                            <DropdownMenuItem
                              variant="destructive"
                              onSelect={() => setDeleting(unit)}
                            >
                              <Trash2 className="size-4" />
                              Delete
                            </DropdownMenuItem>
                          )}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  )}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      <AlertDialog
        open={Boolean(deleting)}
        onOpenChange={(open) => !open && setDeleting(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Delete unit {deleting?.unitNumber}?
            </AlertDialogTitle>
            <AlertDialogDescription>
              This permanently removes the unit. This cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={busy}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmDelete}
              disabled={busy}
              className="bg-destructive text-white hover:bg-destructive/90"
            >
              {busy ? "Deleting…" : "Delete unit"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
