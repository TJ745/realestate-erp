"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Building2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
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
import { COUNTRIES } from "@/lib/countries";
import { CURRENCIES } from "@/lib/currencies";
import { getSupportedTimezones } from "@/lib/timezones";
import { UploadDropzone } from "@/lib/uploadthing";
import { setCompanyLogo, updateCompany } from "@/modules/companies/actions";
import {
  updateCompanySchema,
  type UpdateCompanyInput,
  type UpdateCompanyOutput,
} from "@/modules/companies/schemas";

type CompanyProfile = {
  name: string;
  logo: string | null;
  email: string | null;
  phone: string | null;
  website: string | null;
  address: string | null;
  city: string | null;
  country: string;
  currency: string;
  timezone: string;
};

const TEXT_FIELDS: {
  name: keyof UpdateCompanyInput;
  label: string;
  placeholder?: string;
  span?: boolean;
}[] = [
  { name: "name", label: "Company name", span: true },
  { name: "email", label: "Email", placeholder: "info@company.com" },
  { name: "phone", label: "Phone", placeholder: "+971 4 000 0000" },
  { name: "website", label: "Website", placeholder: "https://company.com" },
  { name: "city", label: "City", placeholder: "Dubai" },
  { name: "address", label: "Address", span: true },
];

export function CompanySettingsForm({ company }: { company: CompanyProfile }) {
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [logo, setLogo] = useState(company.logo);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const timezones = useMemo(() => getSupportedTimezones(), []);

  const form = useForm<UpdateCompanyInput, unknown, UpdateCompanyOutput>({
    resolver: zodResolver(updateCompanySchema),
    defaultValues: {
      name: company.name,
      email: company.email ?? "",
      phone: company.phone ?? "",
      website: company.website ?? "",
      address: company.address ?? "",
      city: company.city ?? "",
      country: company.country,
      currency: company.currency,
      timezone: company.timezone,
    },
  });

  async function onSubmit() {
    setSaving(true);
    const result = await updateCompany(form.getValues());
    setSaving(false);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    toast.success("Company settings saved.");
    router.refresh();
  }

  async function handleLogoUploaded(url: string) {
    setUploadingLogo(true);
    const result = await setCompanyLogo({ logoUrl: url });
    setUploadingLogo(false);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    setLogo(url);
    toast.success("Company logo updated.");
    router.refresh();
  }

  return (
    <Card>
      <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
        <CardHeader>
          <CardTitle>Company profile</CardTitle>
          <CardDescription>
            Identity and regional defaults used across the platform.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6 pt-6">
          <div className="flex items-center gap-4">
            <Avatar className="size-16 rounded-lg">
              <AvatarImage src={logo ?? undefined} alt={company.name} />
              <AvatarFallback className="rounded-lg">
                <Building2 className="size-6" />
              </AvatarFallback>
            </Avatar>
            <div className="flex-1">
              <p className="mb-2 text-sm font-medium">Company logo</p>
              {uploadingLogo ? (
                <p className="text-sm text-muted-foreground">Saving…</p>
              ) : (
                <UploadDropzone
                  endpoint="companyLogoUploader"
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
                    if (file) void handleLogoUploaded(file.ufsUrl);
                  }}
                  onUploadError={(error) => {
                    toast.error(error.message || "Logo upload failed.");
                  }}
                />
              )}
            </div>
          </div>

          <FieldGroup className="grid gap-6 sm:grid-cols-2">
            {TEXT_FIELDS.map((f) => (
              <Controller
                key={f.name}
                control={form.control}
                name={f.name}
                render={({ field, fieldState }) => (
                  <Field
                    data-invalid={fieldState.invalid}
                    className={f.span ? "sm:col-span-2" : undefined}
                  >
                    <FieldLabel htmlFor={f.name}>{f.label}</FieldLabel>
                    <Input
                      {...field}
                      value={field.value ?? ""}
                      id={f.name}
                      placeholder={f.placeholder}
                      aria-invalid={fieldState.invalid}
                    />
                    <FieldError errors={[fieldState.error]} />
                  </Field>
                )}
              />
            ))}
            <Controller
              control={form.control}
              name="country"
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor="country">Country</FieldLabel>
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger id="country" aria-invalid={fieldState.invalid}>
                      <SelectValue placeholder="Select country" />
                    </SelectTrigger>
                    <SelectContent>
                      {COUNTRIES.map((c) => (
                        <SelectItem key={c.code} value={c.code}>
                          {c.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FieldError errors={[fieldState.error]} />
                </Field>
              )}
            />
            <Controller
              control={form.control}
              name="currency"
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor="currency">Currency</FieldLabel>
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger id="currency" aria-invalid={fieldState.invalid}>
                      <SelectValue placeholder="Select currency" />
                    </SelectTrigger>
                    <SelectContent>
                      {CURRENCIES.map((c) => (
                        <SelectItem key={c.code} value={c.code}>
                          {c.code} — {c.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FieldError errors={[fieldState.error]} />
                </Field>
              )}
            />
            <Controller
              control={form.control}
              name="timezone"
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor="timezone">Timezone</FieldLabel>
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger id="timezone" aria-invalid={fieldState.invalid}>
                      <SelectValue placeholder="Select timezone" />
                    </SelectTrigger>
                    <SelectContent className="max-h-72">
                      {timezones.map((tz) => (
                        <SelectItem key={tz} value={tz}>
                          {tz}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FieldError errors={[fieldState.error]} />
                </Field>
              )}
            />
          </FieldGroup>
        </CardContent>
        <CardFooter className="justify-end border-t pt-6">
          <Button type="submit" disabled={saving}>
            {saving ? "Saving…" : "Save changes"}
          </Button>
        </CardFooter>
      </form>
    </Card>
  );
}
