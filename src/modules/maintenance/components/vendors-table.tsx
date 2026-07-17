"use client";

import { MoreHorizontal, Pencil, Star, Trash2, UserPlus } from "lucide-react";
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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { deleteVendor } from "@/modules/maintenance/vendor-actions";
import { VendorDialog } from "@/modules/maintenance/components/vendor-dialog";
import { invitePortalUser } from "@/modules/members/portal-actions";
import type { VendorRow } from "@/modules/maintenance/types";

function enumLabel(value: string): string {
  return value
    .split("_")
    .map((part) => part.charAt(0) + part.slice(1).toLowerCase())
    .join(" ");
}

export function VendorsTable({
  vendors,
  canUpdate,
  canDelete,
  canInvite,
}: {
  vendors: VendorRow[];
  canUpdate: boolean;
  canDelete: boolean;
  canInvite: boolean;
}) {
  const router = useRouter();
  const [deleting, setDeleting] = useState<VendorRow | null>(null);
  const [busy, setBusy] = useState(false);

  async function handlePortalInvite(vendor: VendorRow) {
    const result = await invitePortalUser({
      kind: "VENDOR",
      vendorId: vendor.id,
    });
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    toast.success(
      result.data.emailSent
        ? `Portal invitation emailed to ${vendor.name}.`
        : "Portal invitation created — email delivery isn't configured.",
    );
  }

  async function confirmDelete() {
    if (!deleting) return;
    setBusy(true);
    const result = await deleteVendor({ id: deleting.id });
    setBusy(false);
    setDeleting(null);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    toast.success("Vendor deleted.");
    router.refresh();
  }

  return (
    <div className="rounded-md border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Vendor</TableHead>
            <TableHead>Category</TableHead>
            <TableHead>Contact</TableHead>
            <TableHead className="text-right">Jobs</TableHead>
            <TableHead>Rating</TableHead>
            <TableHead>Status</TableHead>
            {(canUpdate || canDelete || canInvite) && <TableHead className="w-12" />}
          </TableRow>
        </TableHeader>
        <TableBody>
          {vendors.map((vendor) => (
            <TableRow key={vendor.id}>
              <TableCell>
                <span className="font-medium">{vendor.name}</span>
                {vendor.contactPerson && (
                  <p className="text-xs text-muted-foreground">
                    {vendor.contactPerson}
                  </p>
                )}
              </TableCell>
              <TableCell>{enumLabel(vendor.category)}</TableCell>
              <TableCell>
                <div className="grid text-sm leading-tight">
                  {vendor.phone && <span>{vendor.phone}</span>}
                  {vendor.email && (
                    <span className="text-muted-foreground">
                      {vendor.email}
                    </span>
                  )}
                  {!vendor.phone && !vendor.email && "—"}
                </div>
              </TableCell>
              <TableCell className="text-right">
                {vendor.jobCount}
                {vendor.openJobs > 0 && (
                  <span className="text-xs text-muted-foreground">
                    {" "}
                    ({vendor.openJobs} open)
                  </span>
                )}
              </TableCell>
              <TableCell>
                {vendor.avgRating !== null ? (
                  <span className="flex items-center gap-1 text-sm">
                    <Star className="size-3.5 fill-amber-400 text-amber-400" />
                    {vendor.avgRating.toFixed(1)}
                  </span>
                ) : (
                  <span className="text-muted-foreground">—</span>
                )}
              </TableCell>
              <TableCell>
                <Badge
                  variant={vendor.status === "ACTIVE" ? "default" : "outline"}
                >
                  {vendor.status === "ACTIVE" ? "Active" : "Inactive"}
                </Badge>
              </TableCell>
              {(canUpdate || canDelete || canInvite) && (
                <TableCell>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon" className="size-8">
                        <MoreHorizontal className="size-4" />
                        <span className="sr-only">Vendor actions</span>
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      {canUpdate && (
                        <VendorDialog
                          vendor={vendor}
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
                      {canInvite &&
                        vendor.email &&
                        vendor.status === "ACTIVE" && (
                          <DropdownMenuItem
                            onSelect={() => handlePortalInvite(vendor)}
                          >
                            <UserPlus className="size-4" />
                            Invite to portal
                          </DropdownMenuItem>
                        )}
                      {canDelete && vendor.jobCount === 0 && (
                        <DropdownMenuItem
                          variant="destructive"
                          onSelect={() => setDeleting(vendor)}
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

      <AlertDialog
        open={Boolean(deleting)}
        onOpenChange={(open) => !open && setDeleting(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete {deleting?.name}?</AlertDialogTitle>
            <AlertDialogDescription>
              Vendors with job history cannot be deleted — set them inactive
              instead. This cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={busy}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmDelete}
              disabled={busy}
              className="bg-destructive text-white hover:bg-destructive/90"
            >
              {busy ? "Deleting…" : "Delete vendor"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
