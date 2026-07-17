"use client";

import { ImagePlus, Trash2 } from "lucide-react";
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
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { UploadDropzone } from "@/lib/uploadthing";
import { createDocument, deleteDocument } from "@/modules/documents/actions";

type Photo = { id: string; url: string; name: string };

export function UnitPhotosDialog({
  unitId,
  unitNumber,
  photos,
  canUpload,
  canDelete,
  trigger,
}: {
  unitId: string;
  unitNumber: string;
  photos: Photo[];
  canUpload: boolean;
  canDelete: boolean;
  trigger: React.ReactNode;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [deleting, setDeleting] = useState<Photo | null>(null);
  const [busy, setBusy] = useState(false);

  async function confirmDelete() {
    if (!deleting) return;
    setBusy(true);
    const result = await deleteDocument({ id: deleting.id });
    setBusy(false);
    setDeleting(null);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    router.refresh();
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="max-h-[90svh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Photos — unit {unitNumber}</DialogTitle>
          <DialogDescription>
            Shown in the public gallery once this unit is published.
          </DialogDescription>
        </DialogHeader>

        {photos.length > 0 && (
          <div className="grid grid-cols-3 gap-2">
            {photos.map((photo) => (
              <div key={photo.id} className="group relative aspect-square">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={photo.url}
                  alt={photo.name}
                  className="size-full rounded-md object-cover"
                />
                {canDelete && (
                  <button
                    type="button"
                    onClick={() => setDeleting(photo)}
                    className="absolute top-1 right-1 rounded-full bg-black/60 p-1 opacity-0 transition-opacity group-hover:opacity-100"
                  >
                    <Trash2 className="size-3.5 text-white" />
                    <span className="sr-only">Delete photo</span>
                  </button>
                )}
              </div>
            ))}
          </div>
        )}

        {photos.length === 0 && (
          <div className="flex flex-col items-center gap-2 rounded-md border border-dashed py-8 text-center">
            <ImagePlus className="size-6 text-muted-foreground" />
            <p className="text-sm text-muted-foreground">No photos yet.</p>
          </div>
        )}

        {canUpload &&
          (uploading ? (
            <p className="text-center text-sm text-muted-foreground">
              Saving…
            </p>
          ) : (
            <UploadDropzone
              endpoint="documentUploader"
              config={{ mode: "auto" }}
              appearance={{
                container:
                  "border border-dashed border-border rounded-md bg-transparent p-2 ut-uploading:opacity-60",
                label: "text-foreground text-xs",
                allowedContent: "text-muted-foreground text-[10px]",
                button:
                  "ut-ready:bg-primary ut-ready:text-primary-foreground text-xs h-7 px-2 after:bg-primary/60",
              }}
              onClientUploadComplete={async (res) => {
                if (!res?.length) return;
                setUploading(true);
                for (const file of res) {
                  await createDocument({
                    name: file.name,
                    category: "PHOTO",
                    expiryDate: "",
                    linkedType: "UNIT",
                    linkedId: unitId,
                    notes: "",
                    fileKey: file.key,
                    fileUrl: file.ufsUrl,
                    fileType: file.type,
                    fileSize: file.size,
                  });
                }
                setUploading(false);
                toast.success(
                  res.length > 1 ? "Photos uploaded." : "Photo uploaded.",
                );
                router.refresh();
              }}
              onUploadError={(error) => {
                toast.error(error.message || "Upload failed.");
              }}
            />
          ))}
      </DialogContent>

      <AlertDialog
        open={Boolean(deleting)}
        onOpenChange={(next) => !next && setDeleting(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this photo?</AlertDialogTitle>
            <AlertDialogDescription>
              It will be removed from the public listing immediately.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={busy}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmDelete}
              disabled={busy}
              className="bg-destructive text-white hover:bg-destructive/90"
            >
              {busy ? "Deleting…" : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Dialog>
  );
}
