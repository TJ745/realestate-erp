"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { submitAccessRequest } from "@/modules/admin/public-actions";
import {
  accessRequestSchema,
  type AccessRequestInput,
  type AccessRequestOutput,
} from "@/modules/admin/schemas";

export function RequestAccessForm() {
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const form = useForm<AccessRequestInput, unknown, AccessRequestOutput>({
    resolver: zodResolver(accessRequestSchema),
    defaultValues: {
      name: "",
      email: "",
      companyName: "",
      phone: "",
      message: "",
    },
  });

  async function onSubmit() {
    const values = form.getValues();
    setSubmitting(true);
    setFormError(null);
    const result = await submitAccessRequest(values);
    setSubmitting(false);
    if (!result.ok) {
      setFormError(result.error);
      return;
    }
    setSent(true);
  }

  if (sent) {
    return (
      <Card>
        <CardContent className="pt-6 text-center">
          <h2 className="text-lg font-semibold">Request received</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Thanks — we&apos;ll review your request and email you at the
            address you provided once it's approved.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardContent className="pt-6">
        <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
          <FieldGroup>
            <Controller
              control={form.control}
              name="name"
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor="name">Full name</FieldLabel>
                  <Input
                    {...field}
                    id="name"
                    autoComplete="name"
                    placeholder="Jane Smith"
                    aria-invalid={fieldState.invalid}
                  />
                  <FieldError errors={[fieldState.error]} />
                </Field>
              )}
            />
            <Controller
              control={form.control}
              name="email"
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor="email">Work email</FieldLabel>
                  <Input
                    {...field}
                    id="email"
                    type="email"
                    autoComplete="email"
                    placeholder="you@company.com"
                    aria-invalid={fieldState.invalid}
                  />
                  <FieldError errors={[fieldState.error]} />
                </Field>
              )}
            />
            <Controller
              control={form.control}
              name="companyName"
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor="companyName">Company name</FieldLabel>
                  <Input
                    {...field}
                    id="companyName"
                    placeholder="Acme Realty"
                    aria-invalid={fieldState.invalid}
                  />
                  <FieldError errors={[fieldState.error]} />
                </Field>
              )}
            />
            <Controller
              control={form.control}
              name="phone"
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor="phone">Phone (optional)</FieldLabel>
                  <Input
                    {...field}
                    value={field.value ?? ""}
                    id="phone"
                    type="tel"
                    autoComplete="tel"
                    aria-invalid={fieldState.invalid}
                  />
                  <FieldError errors={[fieldState.error]} />
                </Field>
              )}
            />
            <Controller
              control={form.control}
              name="message"
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor="message">
                    Tell us about your agency (optional)
                  </FieldLabel>
                  <Textarea
                    {...field}
                    value={field.value ?? ""}
                    id="message"
                    rows={4}
                    placeholder="Portfolio size, number of agents, what you're looking for…"
                    aria-invalid={fieldState.invalid}
                  />
                  <FieldError errors={[fieldState.error]} />
                </Field>
              )}
            />
            {formError && (
              <p className="text-sm text-destructive">{formError}</p>
            )}
            <Button type="submit" className="w-full rounded-full" disabled={submitting}>
              {submitting ? "Sending…" : "Request access"}
            </Button>
          </FieldGroup>
        </form>
      </CardContent>
    </Card>
  );
}
