import type { Metadata } from "next";

import { hasPermission, requirePermission } from "@/lib/auth/session";
import { prisma } from "@/lib/db";
import { LeaveManager } from "@/modules/hr/components/leave-manager";
import type { EmployeeOption, LeaveRow } from "@/modules/hr/types";

export const metadata: Metadata = { title: "Leave" };

export default async function LeavePage() {
  const ctx = await requirePermission("hr:view");
  const companyId = ctx.membership.companyId;

  const [leaves, employees] = await Promise.all([
    prisma.leaveRequest.findMany({
      where: { companyId },
      include: {
        employee: { select: { firstName: true, lastName: true } },
        approvedBy: { select: { name: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 200,
    }),
    prisma.employee.findMany({
      where: { companyId, status: { not: "TERMINATED" } },
      select: { id: true, firstName: true, lastName: true },
      orderBy: { firstName: "asc" },
    }),
  ]);

  const rows: LeaveRow[] = leaves.map((leave) => ({
    id: leave.id,
    employeeName: `${leave.employee.firstName} ${leave.employee.lastName}`,
    type: leave.type,
    startDate: leave.startDate.toISOString(),
    endDate: leave.endDate.toISOString(),
    days: leave.days,
    reason: leave.reason,
    status: leave.status,
    approvedByName: leave.approvedBy?.name ?? null,
  }));

  const employeeOptions: EmployeeOption[] = employees.map((e) => ({
    id: e.id,
    name: `${e.firstName} ${e.lastName}`,
  }));

  return (
    <LeaveManager
      leaves={rows}
      employees={employeeOptions}
      canCreate={hasPermission(ctx, "hr:create")}
      canDecide={hasPermission(ctx, "hr:update")}
    />
  );
}
