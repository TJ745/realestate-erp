"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { CheckCircle2 } from "lucide-react";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { submitPropertyInquiry } from "@/modules/public-site/actions";
import {
  submitPropertyInquirySchema,
  type SubmitPropertyInquiryInput,
  type SubmitPropertyInquiryOutput,
} from "@/modules/public-site/schemas";

export function InquiryForm({
  unitId,
  agentName,
}: {
  unitId: string;
  agentName: string | null;
}) {
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const form = useForm<
    SubmitPropertyInquiryInput,
    unknown,
    SubmitPropertyInquiryOutput
  >({
    resolver: zodResolver(submitPropertyInquirySchema),
    defaultValues: {
      unitId,
      name: "",
      email: "",
      phone: "",
      message: "Hi, I'm interested in this property. Please contact me.",
    },
  });

  async function onSubmit() {
    const values = form.getValues();
    setSubmitting(true);
    setError(null);
    const result = await submitPropertyInquiry(values);
    setSubmitting(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setSent(true);
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">
          {agentName ? `Contact ${agentName}` : "Contact the agent"}
        </CardTitle>
      </CardHeader>
      <CardContent>
        {sent ? (
          <div className="flex flex-col items-center gap-2 py-6 text-center">
            <CheckCircle2 className="size-8 text-emerald-400" />
            <p className="font-medium">Message sent</p>
            <p className="text-sm text-muted-foreground">
              The agent will get back to you shortly.
            </p>
          </div>
        ) : (
          <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
            <FieldGroup>
              <Controller
                control={form.control}
                name="name"
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor="inq-name">Name</FieldLabel>
                    <Input
                      {...field}
                      id="inq-name"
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
                    <FieldLabel htmlFor="inq-email">Email</FieldLabel>
                    <Input
                      {...field}
                      id="inq-email"
                      type="email"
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
                    <FieldLabel htmlFor="inq-phone">
                      Phone (optional)
                    </FieldLabel>
                    <Input
                      {...field}
                      value={field.value ?? ""}
                      id="inq-phone"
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
                    <FieldLabel htmlFor="inq-message">Message</FieldLabel>
                    <Textarea
                      {...field}
                      id="inq-message"
                      rows={4}
                      aria-invalid={fieldState.invalid}
                    />
                    <FieldError errors={[fieldState.error]} />
                  </Field>
                )}
              />
              {error && <p className="text-sm text-destructive">{error}</p>}
              <Button type="submit" disabled={submitting} className="w-full">
                {submitting ? "Sending…" : "Send message"}
              </Button>
            </FieldGroup>
          </form>
        )}
      </CardContent>
    </Card>
  );
}
