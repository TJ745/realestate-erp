"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";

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
import { updateCompany } from "@/modules/companies/actions";
import {
  updateCompanySchema,
  type UpdateCompanyInput,
  type UpdateCompanyOutput,
} from "@/modules/companies/schemas";

type CompanyProfile = {
  name: string;
  email: string | null;
  phone: string | null;
  website: string | null;
  address: string | null;
  city: string | null;
  country: string;
  currency: string;
  timezone: string;
};

const FIELDS: {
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
  { name: "country", label: "Country (ISO-2)" },
  { name: "currency", label: "Currency (ISO-3)" },
  { name: "timezone", label: "Timezone" },
];

export function CompanySettingsForm({ company }: { company: CompanyProfile }) {
  const router = useRouter();
  const [saving, setSaving] = useState(false);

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

  return (
    <Card>
      <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
        <CardHeader>
          <CardTitle>Company profile</CardTitle>
          <CardDescription>
            Identity and regional defaults used across the platform.
          </CardDescription>
        </CardHeader>
        <CardContent className="pt-6">
          <FieldGroup className="grid gap-6 sm:grid-cols-2">
            {FIELDS.map((f) => (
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
