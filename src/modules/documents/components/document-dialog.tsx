"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { CheckCircle2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { UploadDropzone } from "@/lib/uploadthing";
import { createDocument, updateDocument } from "@/modules/documents/actions";
import {
  DOCUMENT_CATEGORIES,
  DOCUMENT_LINK_TYPES,
  updateDocumentSchema,
  type DocumentLinkTypeValue,
  type UpdateDocumentInput,
  type UpdateDocumentOutput,
} from "@/modules/documents/schemas";
import type { DocumentRow, LinkOptions } from "@/modules/documents/types";

const NONE = "NONE";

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

const LINK_LABELS: Record<DocumentLinkTypeValue, string> = {
  NONE: "Not linked",
  CONTACT: "Contact",
  BUILDING: "Building",
  UNIT: "Unit",
  LEASE: "Lease",
  SALE: "Sale",
  TICKET: "Maintenance ticket",
  EMPLOYEE: "Employee",
};

type UploadedFile = {
  key: string;
  url: string;
  name: string;
  size: number;
  type: string;
};

export function DocumentDialog({
  document,
  linkOptions,
  trigger,
}: {
  document?: DocumentRow;
  linkOptions: LinkOptions;
  trigger: React.ReactNode;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploaded, setUploaded] = useState<UploadedFile | null>(null);
  const isEdit = Boolean(document);

  const form = useForm<UpdateDocumentInput, unknown, UpdateDocumentOutput>({
    resolver: zodResolver(updateDocumentSchema),
    defaultValues: {
      id: document?.id ?? "new",
      name: document?.name ?? "",
      category: document?.category ?? "OTHER",
      expiryDate: document?.expiryDate?.slice(0, 10) ?? "",
      linkedType: document?.linkedType ?? "NONE",
      linkedId: document?.linkedId ?? "",
      notes: document?.notes ?? "",
    },
  });
  const linkedType = form.watch("linkedType");
  const options =
    linkedType !== "NONE" ? (linkOptions[linkedType] ?? []) : [];

  async function onSubmit() {
    const values = form.getValues();
    if (!isEdit && !uploaded) {
      toast.error("Upload a file first.");
      return;
    }
    setSaving(true);
    const result = isEdit
      ? await updateDocument(values)
      : await createDocument({
          ...values,
          fileKey: uploaded!.key,
          fileUrl: uploaded!.url,
          fileType: uploaded!.type,
          fileSize: uploaded!.size,
        });
    setSaving(false);
    if (!result.ok) {
      toast.error(result.fieldErrors?.linkedId?.[0] ?? result.error);
      return;
    }
    toast.success(isEdit ? "Document updated." : "Document saved.");
    setOpen(false);
    setUploaded(null);
    if (!isEdit) form.reset();
    router.refresh();
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) setUploaded(null);
      }}
    >
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="max-h-[90svh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>
            {isEdit ? "Edit document" : "Upload document"}
          </DialogTitle>
          <DialogDescription>
            {isEdit
              ? "Update the document's details and links."
              : "Upload the file first, then describe and link it."}
          </DialogDescription>
        </DialogHeader>

        {!isEdit &&
          (uploaded ? (
            <div className="flex items-center gap-2 rounded-md border border-emerald-400/40 p-3 text-sm">
              <CheckCircle2 className="size-4 text-emerald-400" />
              <span className="min-w-0 flex-1 truncate">{uploaded.name}</span>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setUploaded(null)}
              >
                Replace
              </Button>
            </div>
          ) : (
            <UploadDropzone
              endpoint="documentUploader"
              config={{ mode: "auto" }}
              appearance={{
                container:
                  "border border-dashed border-border rounded-md bg-transparent ut-uploading:opacity-60",
                label: "text-foreground text-sm",
                allowedContent: "text-muted-foreground text-xs",
                button:
                  "ut-ready:bg-primary ut-ready:text-primary-foreground text-sm h-8 px-3 after:bg-primary/60",
              }}
              onClientUploadComplete={(res) => {
                const file = res?.[0];
                if (!file) return;
                setUploaded({
                  key: file.key,
                  url: file.ufsUrl,
                  name: file.name,
                  size: file.size,
                  type: file.type,
                });
                if (!form.getValues("name")) {
                  form.setValue("name", file.name.replace(/\.[^.]+$/, ""));
                }
                toast.success("File uploaded — add the details below.");
              }}
              onUploadError={(error) => {
                toast.error(error.message || "Upload failed.");
              }}
            />
          ))}

        <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
          <FieldGroup>
            <Controller
              control={form.control}
              name="name"
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor="d-name">Name</FieldLabel>
                  <Input
                    {...field}
                    id="d-name"
                    placeholder="Tenancy contract — L-2026-0001"
                    aria-invalid={fieldState.invalid}
                  />
                  <FieldError errors={[fieldState.error]} />
                </Field>
              )}
            />
            <div className="grid grid-cols-2 gap-4">
              <Controller
                control={form.control}
                name="category"
                render={({ field }) => (
                  <Field>
                    <FieldLabel htmlFor="d-category">Category</FieldLabel>
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger id="d-category">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {DOCUMENT_CATEGORIES.map((category) => (
                          <SelectItem key={category} value={category}>
                            {CATEGORY_LABELS[category]}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </Field>
                )}
              />
              <Controller
                control={form.control}
                name="expiryDate"
                render={({ field }) => (
                  <Field>
                    <FieldLabel htmlFor="d-expiry">Expiry date</FieldLabel>
                    <Input
                      {...field}
                      value={field.value ?? ""}
                      id="d-expiry"
                      type="date"
                    />
                  </Field>
                )}
              />
              <Controller
                control={form.control}
                name="linkedType"
                render={({ field }) => (
                  <Field>
                    <FieldLabel htmlFor="d-link-type">Link to</FieldLabel>
                    <Select
                      value={field.value}
                      onValueChange={(v) => {
                        field.onChange(v);
                        form.setValue("linkedId", "");
                      }}
                    >
                      <SelectTrigger id="d-link-type">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {DOCUMENT_LINK_TYPES.map((type) => (
                          <SelectItem key={type} value={type}>
                            {LINK_LABELS[type]}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </Field>
                )}
              />
              {linkedType !== NONE && (
                <Controller
                  control={form.control}
                  name="linkedId"
                  render={({ field, fieldState }) => (
                    <Field data-invalid={fieldState.invalid}>
                      <FieldLabel htmlFor="d-link-record">Record</FieldLabel>
                      <Select
                        value={field.value ? field.value : undefined}
                        onValueChange={field.onChange}
                      >
                        <SelectTrigger
                          id="d-link-record"
                          aria-invalid={fieldState.invalid}
                        >
                          <SelectValue placeholder="Select record" />
                        </SelectTrigger>
                        <SelectContent>
                          {options.map((option) => (
                            <SelectItem key={option.id} value={option.id}>
                              {option.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FieldError errors={[fieldState.error]} />
                    </Field>
                  )}
                />
              )}
            </div>
            <Controller
              control={form.control}
              name="notes"
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor="d-notes">Notes</FieldLabel>
                  <Input
                    {...field}
                    value={field.value ?? ""}
                    id="d-notes"
                    aria-invalid={fieldState.invalid}
                  />
                  <FieldError errors={[fieldState.error]} />
                </Field>
              )}
            />
          </FieldGroup>
          <DialogFooter className="mt-6">
            <Button type="submit" disabled={saving || (!isEdit && !uploaded)}>
              {saving
                ? "Saving…"
                : isEdit
                  ? "Save changes"
                  : "Save document"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
