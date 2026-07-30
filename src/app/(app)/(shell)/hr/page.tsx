import type { Metadata } from "next";
import { IdCard, Pencil, Plus } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { hasPermission, requirePermission } from "@/lib/auth/session";
import { prisma } from "@/lib/db";
import { formatDate } from "@/lib/format";
import { DepartmentManager } from "@/modules/hr/components/department-manager";
import { EmployeeDialog } from "@/modules/hr/components/employee-dialog";
import type { DepartmentOption, EmployeeRow } from "@/modules/hr/types";

export const metadata: Metadata = { title: "Employees" };

const STATUS_STYLES: Record<string, string> = {
  ACTIVE: "border-emerald-400/40 text-emerald-400",
  ON_LEAVE: "border-amber-400/40 text-amber-400",
  TERMINATED: "text-muted-foreground",
};

function enumLabel(value: string): string {
  return value
    .split("_")
    .map((part) => part.charAt(0) + part.slice(1).toLowerCase())
    .join(" ");
}

export default async function EmployeesPage() {
  const ctx = await requirePermission("hr:view");
  const companyId = ctx.membership.companyId;

  const [employees, departmentRows, branches, membershipRows] =
    await Promise.all([
      prisma.employee.findMany({
        where: { companyId },
        include: { department: { select: { id: true, name: true } } },
        orderBy: [{ status: "asc" }, { employeeNumber: "asc" }],
      }),
      prisma.department.findMany({
        where: { companyId },
        include: { _count: { select: { employees: true } } },
        orderBy: { name: "asc" },
      }),
      prisma.branch.findMany({
        where: { companyId, status: "ACTIVE" },
        select: { id: true, name: true },
      }),
      prisma.membership.findMany({
        where: { companyId, status: "ACTIVE" },
        select: { user: { select: { id: true, name: true } } },
      }),
    ]);

  const rows: EmployeeRow[] = employees.map((e) => ({
    id: e.id,
    employeeNumber: e.employeeNumber,
    firstName: e.firstName,
    lastName: e.lastName,
    email: e.email,
    phone: e.phone,
    jobTitle: e.jobTitle,
    departmentId: e.department?.id ?? null,
    departmentName: e.department?.name ?? null,
    branchId: e.branchId,
    userId: e.userId,
    employmentType: e.employmentType,
    status: e.status,
    joinDate: e.joinDate.toISOString(),
    endDate: e.endDate?.toISOString() ?? null,
    basicSalary: e.basicSalary ? Number(e.basicSalary) : null,
    housingAllowance: e.housingAllowance ? Number(e.housingAllowance) : null,
    transportationAllowance: e.transportationAllowance
      ? Number(e.transportationAllowance)
      : null,
    mobileAllowance: e.mobileAllowance ? Number(e.mobileAllowance) : null,
    foodAllowance: e.foodAllowance ? Number(e.foodAllowance) : null,
    otherAllowances: e.otherAllowances ? Number(e.otherAllowances) : null,
    nationality: e.nationality,
    emergencyContact: e.emergencyContact,
    notes: e.notes,
  }));

  const departments: DepartmentOption[] = departmentRows.map((d) => ({
    id: d.id,
    name: d.name,
    employeeCount: d._count.employees,
  }));
  const users = membershipRows.map((m) => m.user);

  const canCreate = hasPermission(ctx, "hr:create");
  const canUpdate = hasPermission(ctx, "hr:update");
  const activeCount = rows.filter((r) => r.status === "ACTIVE").length;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          {rows.length} employee{rows.length === 1 ? "" : "s"} · {activeCount}{" "}
          active
        </p>
        <div className="flex gap-2">
          <DepartmentManager
            departments={departments}
            canCreate={canCreate}
            canUpdate={canUpdate}
            canDelete={hasPermission(ctx, "hr:delete")}
          />
          {canCreate && (
            <EmployeeDialog
              departments={departments}
              branches={branches}
              users={users}
              trigger={
                <Button size="sm">
                  <Plus className="size-4" />
                  New employee
                </Button>
              }
            />
          )}
        </div>
      </div>

      {rows.length === 0 ? (
        <EmptyState
          icon={IdCard}
          title="No employees yet"
          description="Add your team to track leave, attendance, and payroll."
        />
      ) : (
        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Employee</TableHead>
                <TableHead>Job title</TableHead>
                <TableHead>Department</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Joined</TableHead>
                <TableHead>Status</TableHead>
                {canUpdate && <TableHead className="w-12" />}
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((row) => (
                <TableRow key={row.id}>
                  <TableCell>
                    <span className="font-medium">
                      {row.firstName} {row.lastName}
                    </span>
                    <p className="font-mono text-xs text-muted-foreground">
                      {row.employeeNumber}
                    </p>
                  </TableCell>
                  <TableCell>{row.jobTitle ?? "—"}</TableCell>
                  <TableCell>{row.departmentName ?? "—"}</TableCell>
                  <TableCell>{enumLabel(row.employmentType)}</TableCell>
                  <TableCell className="text-muted-foreground">
                    {formatDate(row.joinDate)}
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant="outline"
                      className={STATUS_STYLES[row.status]}
                    >
                      {enumLabel(row.status)}
                    </Badge>
                  </TableCell>
                  {canUpdate && (
                    <TableCell>
                      <EmployeeDialog
                        employee={row}
                        departments={departments}
                        branches={branches}
                        users={users}
                        trigger={
                          <Button
                            variant="ghost"
                            size="icon"
                            className="size-8"
                          >
                            <Pencil className="size-4" />
                            <span className="sr-only">Edit employee</span>
                          </Button>
                        }
                      />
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
