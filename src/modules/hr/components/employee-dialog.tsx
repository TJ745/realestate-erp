"use client";

import { zodResolver } from "@hookform/resolvers/zod";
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
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldSeparator,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { createEmployee, updateEmployee } from "@/modules/hr/actions";
import {
  EMPLOYEE_STATUSES,
  EMPLOYMENT_TYPES,
  updateEmployeeSchema,
  type UpdateEmployeeInput,
  type UpdateEmployeeOutput,
} from "@/modules/hr/schemas";
import type {
  DepartmentOption,
  EmployeeRow,
  LinkableUserOption,
} from "@/modules/hr/types";

const NONE = "none";

function enumLabel(value: string): string {
  return value
    .split("_")
    .map((part) => part.charAt(0) + part.slice(1).toLowerCase())
    .join(" ");
}

export function EmployeeDialog({
  employee,
  departments,
  branches,
  users,
  trigger,
}: {
  employee?: EmployeeRow;
  departments: DepartmentOption[];
  branches: { id: string; name: string }[];
  users: LinkableUserOption[];
  trigger: React.ReactNode;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const isEdit = Boolean(employee);

  const form = useForm<UpdateEmployeeInput, unknown, UpdateEmployeeOutput>({
    resolver: zodResolver(updateEmployeeSchema),
    defaultValues: {
      id: employee?.id ?? "new",
      firstName: employee?.firstName ?? "",
      lastName: employee?.lastName ?? "",
      email: employee?.email ?? "",
      phone: employee?.phone ?? "",
      jobTitle: employee?.jobTitle ?? "",
      departmentId: employee?.departmentId ?? "",
      branchId: employee?.branchId ?? "",
      userId: employee?.userId ?? "",
      employmentType:
        (employee?.employmentType as UpdateEmployeeInput["employmentType"]) ??
        "FULL_TIME",
      status: employee?.status ?? "ACTIVE",
      joinDate:
        employee?.joinDate.slice(0, 10) ??
        new Date().toISOString().slice(0, 10),
      endDate: employee?.endDate?.slice(0, 10) ?? "",
      basicSalary: employee?.basicSalary?.toString() ?? "",
      housingAllowance: employee?.housingAllowance?.toString() ?? "",
      transportationAllowance:
        employee?.transportationAllowance?.toString() ?? "",
      mobileAllowance: employee?.mobileAllowance?.toString() ?? "",
      foodAllowance: employee?.foodAllowance?.toString() ?? "",
      otherAllowances: employee?.otherAllowances?.toString() ?? "",
      nationality: employee?.nationality ?? "",
      emergencyContact: employee?.emergencyContact ?? "",
      notes: employee?.notes ?? "",
    },
  });

  async function onSubmit() {
    const values = form.getValues();
    setSaving(true);
    const result = isEdit
      ? await updateEmployee(values)
      : await createEmployee(values);
    setSaving(false);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    toast.success(isEdit ? "Employee updated." : "Employee added.");
    setOpen(false);
    if (!isEdit) form.reset();
    router.refresh();
  }

  function textField(
    name: keyof UpdateEmployeeInput,
    label: string,
    placeholder?: string,
    type?: string,
  ) {
    return (
      <Controller
        control={form.control}
        name={name}
        render={({ field, fieldState }) => (
          <Field data-invalid={fieldState.invalid}>
            <FieldLabel htmlFor={`emp-${name}`}>{label}</FieldLabel>
            <Input
              {...field}
              value={(field.value as string | undefined) ?? ""}
              id={`emp-${name}`}
              placeholder={placeholder}
              type={type}
              min={type === "number" ? 0 : undefined}
              aria-invalid={fieldState.invalid}
            />
            <FieldError errors={[fieldState.error]} />
          </Field>
        )}
      />
    );
  }

  function refSelect(
    name: "departmentId" | "branchId" | "userId",
    label: string,
    options: { id: string; name: string }[],
    placeholder: string,
    description?: string,
  ) {
    return (
      <Controller
        control={form.control}
        name={name}
        render={({ field }) => (
          <Field>
            <FieldLabel htmlFor={`emp-${name}`}>{label}</FieldLabel>
            <Select
              value={field.value ? field.value : NONE}
              onValueChange={(v) => field.onChange(v === NONE ? "" : v)}
            >
              <SelectTrigger id={`emp-${name}`}>
                <SelectValue placeholder={placeholder} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={NONE}>{placeholder}</SelectItem>
                {options.map((option) => (
                  <SelectItem key={option.id} value={option.id}>
                    {option.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {description && <FieldDescription>{description}</FieldDescription>}
          </Field>
        )}
      />
    );
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="max-h-[90svh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>
            {isEdit
              ? `Edit ${employee?.employeeNumber}`
              : "New employee"}
          </DialogTitle>
          <DialogDescription>
            {isEdit
              ? "Update the employee record."
              : "Add a team member to the HR registry."}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
          <FieldGroup>
            <div className="grid grid-cols-2 gap-4">
              {textField("firstName", "First name")}
              {textField("lastName", "Last name")}
              {textField("email", "Email", "person@company.com", "email")}
              {textField("phone", "Phone")}
              {textField("jobTitle", "Job title", "Property Consultant")}
              {refSelect(
                "departmentId",
                "Department",
                departments,
                "No department",
              )}
              <Controller
                control={form.control}
                name="employmentType"
                render={({ field }) => (
                  <Field>
                    <FieldLabel htmlFor="emp-type">Employment</FieldLabel>
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger id="emp-type">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {EMPLOYMENT_TYPES.map((type) => (
                          <SelectItem key={type} value={type}>
                            {enumLabel(type)}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </Field>
                )}
              />
              <Controller
                control={form.control}
                name="status"
                render={({ field }) => (
                  <Field>
                    <FieldLabel htmlFor="emp-status">Status</FieldLabel>
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger id="emp-status">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {EMPLOYEE_STATUSES.map((status) => (
                          <SelectItem key={status} value={status}>
                            {enumLabel(status)}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </Field>
                )}
              />
              {textField("joinDate", "Join date", undefined, "date")}
              {textField("endDate", "End date", undefined, "date")}
              {textField("nationality", "Nationality")}
              {textField("emergencyContact", "Emergency contact", "Name · phone")}
              {branches.length > 1 &&
                refSelect("branchId", "Branch", branches, "No branch")}
              {refSelect(
                "userId",
                "Platform account",
                users,
                "No login",
                "Link to a member so their work ties to this record.",
              )}
            </div>
            <FieldSeparator>Compensation (monthly)</FieldSeparator>
            <div className="grid grid-cols-2 gap-4">
              {textField("basicSalary", "Basic salary", "12000", "number")}
              {textField(
                "housingAllowance",
                "Housing allowance",
                "0",
                "number",
              )}
              {textField(
                "transportationAllowance",
                "Transportation allowance",
                "0",
                "number",
              )}
              {textField("mobileAllowance", "Mobile allowance", "0", "number")}
              {textField("foodAllowance", "Food allowance", "0", "number")}
              {textField(
                "otherAllowances",
                "Other allowances",
                "0",
                "number",
              )}
            </div>
            {textField("notes", "Notes")}
          </FieldGroup>
          <DialogFooter className="mt-6">
            <Button type="submit" disabled={saving}>
              {saving ? "Saving…" : isEdit ? "Save changes" : "Add employee"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
