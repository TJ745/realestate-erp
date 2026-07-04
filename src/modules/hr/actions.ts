"use server";

import { revalidatePath } from "next/cache";

import { writeAuditLog } from "@/lib/audit";
import { prisma } from "@/lib/db";
import { ActionError, createCompanyAction } from "@/lib/safe-action";
import type { TenantDb } from "@/lib/tenant";
import {
  createEmployeeSchema,
  createLeaveSchema,
  deleteDepartmentSchema,
  deleteEmployeeSchema,
  departmentSchema,
  leaveIdSchema,
  updateDepartmentSchema,
  updateEmployeeSchema,
  upsertAttendanceSchema,
} from "@/modules/hr/schemas";

function isUniqueViolation(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code: string }).code === "P2002"
  );
}

// ---------------------------------------------------------------
// Departments
// ---------------------------------------------------------------

export const createDepartment = createCompanyAction({
  schema: departmentSchema,
  permission: "hr:create",
  handler: async (input, { ctx, db, companyId }) => {
    let department;
    try {
      department = await db.department.create({
        data: { ...input, companyId },
      });
    } catch (error) {
      if (isUniqueViolation(error)) {
        throw new ActionError(`Department "${input.name}" already exists.`);
      }
      throw error;
    }
    await writeAuditLog({
      companyId,
      actorId: ctx.user.id,
      action: "department.create",
      entityType: "Department",
      entityId: department.id,
      after: { name: department.name },
    });
    revalidatePath("/hr");
    return { id: department.id };
  },
});

export const updateDepartment = createCompanyAction({
  schema: updateDepartmentSchema,
  permission: "hr:update",
  handler: async ({ id, ...data }, { ctx, db, companyId }) => {
    const before = await db.department.findUnique({ where: { id } });
    if (!before) throw new ActionError("Department not found.");
    try {
      await db.department.update({ where: { id }, data });
    } catch (error) {
      if (isUniqueViolation(error)) {
        throw new ActionError(`Department "${data.name}" already exists.`);
      }
      throw error;
    }
    await writeAuditLog({
      companyId,
      actorId: ctx.user.id,
      action: "department.update",
      entityType: "Department",
      entityId: id,
      before: { name: before.name },
      after: { name: data.name },
    });
    revalidatePath("/hr");
    return { id };
  },
});

export const deleteDepartment = createCompanyAction({
  schema: deleteDepartmentSchema,
  permission: "hr:delete",
  handler: async ({ id }, { ctx, db, companyId }) => {
    const department = await db.department.findUnique({
      where: { id },
      include: { _count: { select: { employees: true } } },
    });
    if (!department) throw new ActionError("Department not found.");
    if (department._count.employees > 0) {
      throw new ActionError(
        `Move ${department._count.employees} employee(s) out of this department first.`,
      );
    }
    await db.department.delete({ where: { id } });
    await writeAuditLog({
      companyId,
      actorId: ctx.user.id,
      action: "department.delete",
      entityType: "Department",
      entityId: id,
      before: { name: department.name },
    });
    revalidatePath("/hr");
    return { id };
  },
});

// ---------------------------------------------------------------
// Employees
// ---------------------------------------------------------------

async function assertEmployeeRefs(
  db: TenantDb,
  companyId: string,
  input: {
    departmentId: string | null;
    branchId: string | null;
    userId: string | null;
  },
) {
  if (input.departmentId) {
    const department = await db.department.findUnique({
      where: { id: input.departmentId },
      select: { id: true },
    });
    if (!department) throw new ActionError("Department not found.");
  }
  if (input.branchId) {
    const branch = await db.branch.findUnique({
      where: { id: input.branchId },
      select: { id: true },
    });
    if (!branch) throw new ActionError("Branch not found.");
  }
  if (input.userId) {
    const membership = await prisma.membership.findFirst({
      where: { companyId, userId: input.userId },
      select: { id: true },
    });
    if (!membership) {
      throw new ActionError("Linked user is not a member of this company.");
    }
  }
}

/** "EMP-0001" — sequential per company; caller retries on P2002. */
async function nextEmployeeNumber(db: TenantDb): Promise<string> {
  const count = await db.employee.count();
  return `EMP-${String(count + 1).padStart(4, "0")}`;
}

export const createEmployee = createCompanyAction({
  schema: createEmployeeSchema,
  permission: "hr:create",
  handler: async (input, { ctx, db, companyId }) => {
    await assertEmployeeRefs(db, companyId, input);
    let employee;
    for (let attempt = 0; ; attempt++) {
      const employeeNumber = await nextEmployeeNumber(db);
      try {
        employee = await db.employee.create({
          data: { ...input, companyId, employeeNumber },
        });
        break;
      } catch (error) {
        if (isUniqueViolation(error) && attempt < 3) continue;
        throw error;
      }
    }
    await writeAuditLog({
      companyId,
      actorId: ctx.user.id,
      action: "employee.create",
      entityType: "Employee",
      entityId: employee.id,
      after: {
        employeeNumber: employee.employeeNumber,
        name: `${input.firstName} ${input.lastName}`,
      },
    });
    revalidatePath("/hr");
    return { id: employee.id };
  },
});

export const updateEmployee = createCompanyAction({
  schema: updateEmployeeSchema,
  permission: "hr:update",
  handler: async ({ id, ...data }, { ctx, db, companyId }) => {
    const before = await db.employee.findUnique({ where: { id } });
    if (!before) throw new ActionError("Employee not found.");
    await assertEmployeeRefs(db, companyId, data);
    await db.employee.update({ where: { id }, data });
    await writeAuditLog({
      companyId,
      actorId: ctx.user.id,
      action: "employee.update",
      entityType: "Employee",
      entityId: id,
      before: { status: before.status, jobTitle: before.jobTitle },
      after: { status: data.status, jobTitle: data.jobTitle },
    });
    revalidatePath("/hr");
    return { id };
  },
});

export const deleteEmployee = createCompanyAction({
  schema: deleteEmployeeSchema,
  permission: "hr:delete",
  handler: async ({ id }, { ctx, db, companyId }) => {
    const employee = await db.employee.findUnique({
      where: { id },
      include: {
        _count: { select: { leaveRequests: true, attendance: true } },
      },
    });
    if (!employee) throw new ActionError("Employee not found.");
    if (employee._count.leaveRequests > 0 || employee._count.attendance > 0) {
      throw new ActionError(
        "Employees with leave or attendance history cannot be deleted — set them to terminated instead.",
      );
    }
    await db.employee.delete({ where: { id } });
    await writeAuditLog({
      companyId,
      actorId: ctx.user.id,
      action: "employee.delete",
      entityType: "Employee",
      entityId: id,
      before: { employeeNumber: employee.employeeNumber },
    });
    revalidatePath("/hr");
    return { id };
  },
});

// ---------------------------------------------------------------
// Leave
// ---------------------------------------------------------------

const DAY_MS = 24 * 60 * 60 * 1000;

export const createLeave = createCompanyAction({
  schema: createLeaveSchema,
  permission: "hr:create",
  handler: async (input, { ctx, db, companyId }) => {
    const employee = await db.employee.findUnique({
      where: { id: input.employeeId },
      select: { id: true, status: true },
    });
    if (!employee || employee.status === "TERMINATED") {
      throw new ActionError("Employee not found or terminated.");
    }
    const days =
      Math.round(
        (input.endDate.getTime() - input.startDate.getTime()) / DAY_MS,
      ) + 1;
    const leave = await db.leaveRequest.create({
      data: { ...input, companyId, days },
    });
    await writeAuditLog({
      companyId,
      actorId: ctx.user.id,
      action: "leave.create",
      entityType: "LeaveRequest",
      entityId: leave.id,
      after: { type: input.type, days },
    });
    revalidatePath("/hr/leave");
    return { id: leave.id };
  },
});

export const approveLeave = createCompanyAction({
  schema: leaveIdSchema,
  permission: "hr:update",
  handler: async ({ id }, { ctx, db, companyId }) => {
    const leave = await db.leaveRequest.findUnique({ where: { id } });
    if (!leave) throw new ActionError("Leave request not found.");
    if (leave.status !== "PENDING") {
      throw new ActionError("Only pending requests can be approved.");
    }
    await db.leaveRequest.update({
      where: { id },
      data: {
        status: "APPROVED",
        approvedById: ctx.user.id,
        decidedAt: new Date(),
      },
    });
    await writeAuditLog({
      companyId,
      actorId: ctx.user.id,
      action: "leave.approve",
      entityType: "LeaveRequest",
      entityId: id,
      after: { days: leave.days },
    });
    revalidatePath("/hr/leave");
    return { id };
  },
});

export const rejectLeave = createCompanyAction({
  schema: leaveIdSchema,
  permission: "hr:update",
  handler: async ({ id }, { ctx, db, companyId }) => {
    const leave = await db.leaveRequest.findUnique({ where: { id } });
    if (!leave) throw new ActionError("Leave request not found.");
    if (leave.status !== "PENDING") {
      throw new ActionError("Only pending requests can be rejected.");
    }
    await db.leaveRequest.update({
      where: { id },
      data: {
        status: "REJECTED",
        approvedById: ctx.user.id,
        decidedAt: new Date(),
      },
    });
    await writeAuditLog({
      companyId,
      actorId: ctx.user.id,
      action: "leave.reject",
      entityType: "LeaveRequest",
      entityId: id,
      after: { days: leave.days },
    });
    revalidatePath("/hr/leave");
    return { id };
  },
});

export const cancelLeave = createCompanyAction({
  schema: leaveIdSchema,
  permission: "hr:update",
  handler: async ({ id }, { ctx, db, companyId }) => {
    const leave = await db.leaveRequest.findUnique({ where: { id } });
    if (!leave) throw new ActionError("Leave request not found.");
    if (leave.status !== "PENDING" && leave.status !== "APPROVED") {
      throw new ActionError("This request can no longer be cancelled.");
    }
    await db.leaveRequest.update({
      where: { id },
      data: { status: "CANCELLED", decidedAt: new Date() },
    });
    await writeAuditLog({
      companyId,
      actorId: ctx.user.id,
      action: "leave.cancel",
      entityType: "LeaveRequest",
      entityId: id,
      after: { days: leave.days },
    });
    revalidatePath("/hr/leave");
    return { id };
  },
});

// ---------------------------------------------------------------
// Attendance
// ---------------------------------------------------------------

function normalizeDay(date: Date): Date {
  return new Date(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()),
  );
}

export const upsertAttendance = createCompanyAction({
  schema: upsertAttendanceSchema,
  permission: "hr:update",
  handler: async (input, { db, companyId }) => {
    const employee = await db.employee.findUnique({
      where: { id: input.employeeId },
      select: { id: true },
    });
    if (!employee) throw new ActionError("Employee not found.");
    const date = normalizeDay(input.date);
    const record = await db.attendanceRecord.upsert({
      where: {
        employeeId_date: { employeeId: input.employeeId, date },
      },
      create: {
        companyId,
        employeeId: input.employeeId,
        date,
        status: input.status,
        checkIn: input.checkIn,
        checkOut: input.checkOut,
      },
      update: {
        status: input.status,
        checkIn: input.checkIn,
        checkOut: input.checkOut,
      },
    });
    revalidatePath("/hr/attendance");
    return { id: record.id };
  },
});
