"use client";

import { Check, Plus, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { formatDate } from "@/lib/format";
import {
  approveLeave,
  cancelLeave,
  createLeave,
  rejectLeave,
} from "@/modules/hr/actions";
import {
  createLeaveSchema,
  LEAVE_TYPES,
  type CreateLeaveInput,
  type CreateLeaveOutput,
} from "@/modules/hr/schemas";
import type { EmployeeOption, LeaveRow } from "@/modules/hr/types";

const STATUS_STYLES: Record<string, string> = {
  PENDING: "border-amber-400/40 text-amber-400",
  APPROVED: "border-emerald-400/40 text-emerald-400",
  REJECTED: "text-muted-foreground",
  CANCELLED: "text-muted-foreground",
};

function enumLabel(value: string): string {
  return value.charAt(0) + value.slice(1).toLowerCase();
}

export function LeaveManager({
  leaves,
  employees,
  canCreate,
  canDecide,
}: {
  leaves: LeaveRow[];
  employees: EmployeeOption[];
  canCreate: boolean;
  canDecide: boolean;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  const form = useForm<CreateLeaveInput, unknown, CreateLeaveOutput>({
    resolver: zodResolver(createLeaveSchema),
    defaultValues: {
      employeeId: "",
      type: "ANNUAL",
      startDate: "",
      endDate: "",
      reason: "",
    },
  });

  async function onSubmit() {
    setBusy(true);
    const result = await createLeave(form.getValues());
    setBusy(false);
    if (!result.ok) {
      toast.error(result.fieldErrors?.endDate?.[0] ?? result.error);
      return;
    }
    toast.success("Leave request logged.");
    setOpen(false);
    form.reset();
    router.refresh();
  }

  async function decide(
    action: (input: { id: string }) => Promise<{ ok: boolean; error?: string }>,
    id: string,
    message: string,
  ) {
    setBusy(true);
    const result = await action({ id });
    setBusy(false);
    if (!result.ok) {
      toast.error(result.error ?? "Something went wrong.");
      return;
    }
    toast.success(message);
    router.refresh();
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          {leaves.length} request{leaves.length === 1 ? "" : "s"} — unpaid
          leave feeds payroll deductions.
        </p>
        {canCreate && (
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button size="sm">
                <Plus className="size-4" />
                New request
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-md">
              <DialogHeader>
                <DialogTitle>New leave request</DialogTitle>
                <DialogDescription>
                  Logged on behalf of an employee; approval happens here too.
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
                <FieldGroup>
                  <Controller
                    control={form.control}
                    name="employeeId"
                    render={({ field, fieldState }) => (
                      <Field data-invalid={fieldState.invalid}>
                        <FieldLabel htmlFor="lv-employee">Employee</FieldLabel>
                        <Select
                          value={field.value}
                          onValueChange={field.onChange}
                        >
                          <SelectTrigger
                            id="lv-employee"
                            aria-invalid={fieldState.invalid}
                          >
                            <SelectValue placeholder="Select employee" />
                          </SelectTrigger>
                          <SelectContent>
                            {employees.map((employee) => (
                              <SelectItem key={employee.id} value={employee.id}>
                                {employee.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FieldError errors={[fieldState.error]} />
                      </Field>
                    )}
                  />
                  <div className="grid grid-cols-3 gap-4">
                    <Controller
                      control={form.control}
                      name="type"
                      render={({ field }) => (
                        <Field>
                          <FieldLabel htmlFor="lv-type">Type</FieldLabel>
                          <Select
                            value={field.value}
                            onValueChange={field.onChange}
                          >
                            <SelectTrigger id="lv-type">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              {LEAVE_TYPES.map((type) => (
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
                      name="startDate"
                      render={({ field, fieldState }) => (
                        <Field data-invalid={fieldState.invalid}>
                          <FieldLabel htmlFor="lv-start">From</FieldLabel>
                          <Input
                            {...field}
                            id="lv-start"
                            type="date"
                            aria-invalid={fieldState.invalid}
                          />
                          <FieldError errors={[fieldState.error]} />
                        </Field>
                      )}
                    />
                    <Controller
                      control={form.control}
                      name="endDate"
                      render={({ field, fieldState }) => (
                        <Field data-invalid={fieldState.invalid}>
                          <FieldLabel htmlFor="lv-end">To</FieldLabel>
                          <Input
                            {...field}
                            id="lv-end"
                            type="date"
                            aria-invalid={fieldState.invalid}
                          />
                          <FieldError errors={[fieldState.error]} />
                        </Field>
                      )}
                    />
                  </div>
                  <Controller
                    control={form.control}
                    name="reason"
                    render={({ field, fieldState }) => (
                      <Field data-invalid={fieldState.invalid}>
                        <FieldLabel htmlFor="lv-reason">Reason</FieldLabel>
                        <Textarea
                          {...field}
                          value={field.value ?? ""}
                          id="lv-reason"
                          rows={2}
                          aria-invalid={fieldState.invalid}
                        />
                        <FieldError errors={[fieldState.error]} />
                      </Field>
                    )}
                  />
                </FieldGroup>
                <DialogFooter className="mt-6">
                  <Button type="submit" disabled={busy}>
                    {busy ? "Saving…" : "Log request"}
                  </Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        )}
      </div>

      {leaves.length === 0 ? (
        <div className="rounded-md border border-dashed py-16 text-center text-sm text-muted-foreground">
          No leave requests yet.
        </div>
      ) : (
        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Employee</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Period</TableHead>
                <TableHead className="text-right">Days</TableHead>
                <TableHead>Status</TableHead>
                {canDecide && <TableHead className="w-32" />}
              </TableRow>
            </TableHeader>
            <TableBody>
              {leaves.map((leave) => (
                <TableRow key={leave.id}>
                  <TableCell className="font-medium">
                    {leave.employeeName}
                    {leave.reason && (
                      <p className="max-w-56 truncate text-xs text-muted-foreground">
                        {leave.reason}
                      </p>
                    )}
                  </TableCell>
                  <TableCell>{enumLabel(leave.type)}</TableCell>
                  <TableCell className="whitespace-nowrap text-muted-foreground">
                    {formatDate(leave.startDate)} – {formatDate(leave.endDate)}
                  </TableCell>
                  <TableCell className="text-right">{leave.days}</TableCell>
                  <TableCell>
                    <Badge
                      variant="outline"
                      className={STATUS_STYLES[leave.status]}
                    >
                      {enumLabel(leave.status)}
                    </Badge>
                    {leave.approvedByName && (
                      <p className="text-xs text-muted-foreground">
                        by {leave.approvedByName}
                      </p>
                    )}
                  </TableCell>
                  {canDecide && (
                    <TableCell>
                      {leave.status === "PENDING" && (
                        <div className="flex gap-1">
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-7"
                            disabled={busy}
                            onClick={() =>
                              decide(approveLeave, leave.id, "Leave approved.")
                            }
                          >
                            <Check className="size-3.5" />
                            Approve
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            className="h-7"
                            disabled={busy}
                            onClick={() =>
                              decide(rejectLeave, leave.id, "Leave rejected.")
                            }
                          >
                            <X className="size-3.5" />
                          </Button>
                        </div>
                      )}
                      {leave.status === "APPROVED" && (
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-7"
                          disabled={busy}
                          onClick={() =>
                            decide(cancelLeave, leave.id, "Leave cancelled.")
                          }
                        >
                          Cancel
                        </Button>
                      )}
                    </TableCell>
                  )}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}
