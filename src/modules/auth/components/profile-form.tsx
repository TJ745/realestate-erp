"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { authClient } from "@/lib/auth/auth-client";
import { UploadDropzone } from "@/lib/uploadthing";
import {
  updateProfileSchema,
  type UpdateProfileInput,
} from "@/modules/auth/schemas";

function initials(name: string): string {
  return name
    .split(/\s+/)
    .map((part) => part[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

export function ProfileForm({
  name,
  email,
  image,
}: {
  name: string;
  email: string;
  image: string | null;
}) {
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [avatar, setAvatar] = useState(image);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);

  const form = useForm<UpdateProfileInput>({
    resolver: zodResolver(updateProfileSchema),
    defaultValues: { name },
  });

  async function onSubmit(values: UpdateProfileInput) {
    setSaving(true);
    const { error } = await authClient.updateUser({ name: values.name });
    setSaving(false);
    if (error) {
      toast.error(error.message ?? "Could not update your profile.");
      return;
    }
    toast.success("Profile updated.");
    router.refresh();
  }

  async function handleAvatarUploaded(url: string) {
    setUploadingAvatar(true);
    const { error } = await authClient.updateUser({ image: url });
    setUploadingAvatar(false);
    if (error) {
      toast.error(error.message ?? "Could not update your avatar.");
      return;
    }
    setAvatar(url);
    toast.success("Avatar updated.");
    router.refresh();
  }

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
      <FieldGroup>
        <div className="flex items-center gap-4">
          <Avatar className="size-16">
            <AvatarImage src={avatar ?? undefined} alt={name} />
            <AvatarFallback className="text-lg">
              {initials(name)}
            </AvatarFallback>
          </Avatar>
          <div className="flex-1">
            {uploadingAvatar ? (
              <p className="text-sm text-muted-foreground">Saving…</p>
            ) : (
              <UploadDropzone
                endpoint="avatarUploader"
                config={{ mode: "auto" }}
                appearance={{
                  container:
                    "border border-dashed border-border rounded-md bg-transparent p-2 ut-uploading:opacity-60",
                  label: "text-foreground text-xs",
                  allowedContent: "text-muted-foreground text-[10px]",
                  button:
                    "ut-ready:bg-primary ut-ready:text-primary-foreground text-xs h-7 px-2 after:bg-primary/60",
                }}
                onClientUploadComplete={(res) => {
                  const file = res?.[0];
                  if (file) void handleAvatarUploaded(file.ufsUrl);
                }}
                onUploadError={(error) => {
                  toast.error(error.message || "Avatar upload failed.");
                }}
              />
            )}
          </div>
        </div>
        <Controller
          control={form.control}
          name="name"
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor="profile-name">Name</FieldLabel>
              <Input
                {...field}
                id="profile-name"
                aria-invalid={fieldState.invalid}
              />
              <FieldError errors={[fieldState.error]} />
            </Field>
          )}
        />
        <Field>
          <FieldLabel htmlFor="profile-email">Email</FieldLabel>
          <Input id="profile-email" value={email} disabled />
          <FieldDescription>
            Email changes aren&apos;t supported yet.
          </FieldDescription>
        </Field>
        <div>
          <Button type="submit" disabled={saving}>
            {saving ? "Saving…" : "Save changes"}
          </Button>
        </div>
      </FieldGroup>
    </form>
  );
}
