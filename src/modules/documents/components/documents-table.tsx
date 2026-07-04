"use client";

import {
  ExternalLink,
  FileText,
  ImageIcon,
  MoreHorizontal,
  Pencil,
  Trash2,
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
import { cn } from "@/lib/utils";
import { formatBytes, formatDate } from "@/lib/format";
import { deleteDocument } from "@/modules/documents/actions";
import { DocumentDialog } from "@/modules/documents/components/document-dialog";
import type { DocumentRow, LinkOptions } from "@/modules/documents/types";

const CATEGORY_LABELS: Record<string, string> = {
  CONTRACT: "Contract",
  EMIRATES_ID: "Emirates ID",
  PASSPORT: "Passport",
  TITLE_DEED: "Title deed",
  CHEQUE: "Cheque",
  LICENSE: "License",
  INVOICE: "Invoice",
  PHOTO: "Photo",
  OTHER: "Other",
};

export function DocumentsTable({
  documents,
  linkOptions,
  canUpdate,
  canDelete,
}: {
  documents: DocumentRow[];
  linkOptions: LinkOptions;
  canUpdate: boolean;
  canDelete: boolean;
}) {
  const router = useRouter();
  const [deleting, setDeleting] = useState<DocumentRow | null>(null);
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
    toast.success("Document deleted.");
    router.refresh();
  }

  return (
    <>
      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Document</TableHead>
              <TableHead>Category</TableHead>
              <TableHead>Linked to</TableHead>
              <TableHead>Expiry</TableHead>
              <TableHead>Uploaded</TableHead>
              <TableHead className="w-12" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {documents.map((doc) => (
              <TableRow key={doc.id}>
                <TableCell>
                  <div className="flex items-center gap-2">
                    {doc.fileType?.startsWith("image/") ? (
                      <ImageIcon className="size-4 shrink-0 text-muted-foreground" />
                    ) : (
                      <FileText className="size-4 shrink-0 text-muted-foreground" />
                    )}
                    <div className="min-w-0">
                      <a
                        href={doc.fileUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="font-medium hover:underline"
                      >
                        {doc.name}
                      </a>
                      <p className="text-xs text-muted-foreground">
                        {[
                          doc.fileSize !== null
                            ? formatBytes(doc.fileSize)
                            : null,
                          doc.notes,
                        ]
                          .filter(Boolean)
                          .join(" · ")}
                      </p>
                    </div>
                  </div>
                </TableCell>
                <TableCell>
                  <Badge variant="outline">
                    {CATEGORY_LABELS[doc.category]}
                  </Badge>
                </TableCell>
                <TableCell className="text-muted-foreground">
                  {doc.linkedLabel ?? "—"}
                </TableCell>
                <TableCell>
                  {doc.expiryDate ? (
                    <span
                      className={cn(
                        "whitespace-nowrap text-sm",
                        doc.isExpired && "font-medium text-red-400",
                        doc.expiresSoon &&
                          !doc.isExpired &&
                          "font-medium text-amber-400",
                      )}
                    >
                      {formatDate(doc.expiryDate)}
                      {doc.isExpired && " · expired"}
                      {doc.expiresSoon && !doc.isExpired && " · soon"}
                    </span>
                  ) : (
                    "—"
                  )}
                </TableCell>
                <TableCell className="text-muted-foreground">
                  {formatDate(doc.createdAt)}
                  {doc.uploadedByName && (
                    <p className="text-xs">{doc.uploadedByName}</p>
                  )}
                </TableCell>
                <TableCell>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon" className="size-8">
                        <MoreHorizontal className="size-4" />
                        <span className="sr-only">Document actions</span>
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem asChild>
                        <a href={doc.fileUrl} target="_blank" rel="noreferrer">
                          <ExternalLink className="size-4" />
                          Open file
                        </a>
                      </DropdownMenuItem>
                      {canUpdate && (
                        <DocumentDialog
                          document={doc}
                          linkOptions={linkOptions}
                          trigger={
                            <DropdownMenuItem
                              onSelect={(e) => e.preventDefault()}
                            >
                              <Pencil className="size-4" />
                              Edit details
                            </DropdownMenuItem>
                          }
                        />
                      )}
                      {canDelete && (
                        <DropdownMenuItem
                          variant="destructive"
                          onSelect={() => setDeleting(doc)}
                        >
                          <Trash2 className="size-4" />
                          Delete
                        </DropdownMenuItem>
                      )}
                    </DropdownMenuContent>
                  </DropdownMenu>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <AlertDialog
        open={Boolean(deleting)}
        onOpenChange={(open) => !open && setDeleting(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete {deleting?.name}?</AlertDialogTitle>
            <AlertDialogDescription>
              The file is removed from storage as well. This cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={busy}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmDelete}
              disabled={busy}
              className="bg-destructive text-white hover:bg-destructive/90"
            >
              {busy ? "Deleting…" : "Delete document"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
