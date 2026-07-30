import "server-only";

import { prisma } from "@/lib/db";
import type { PayrollRow } from "@/modules/hr/types";

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Payroll preparation for one month (cash figures, not a payroll run):
 * gross = basic salary + sum of all allowances; deduction = approved UNPAID
 * leave days overlapping the month, valued at basic/30 per day.
 */
export async function getPayrollPrep(
  companyId: string,
  year: number,
  month: number, // 1-12
): Promise<PayrollRow[]> {
  const monthStart = new Date(Date.UTC(year, month - 1, 1));
  const monthEnd = new Date(Date.UTC(year, month, 0)); // last day of month

  const [employees, unpaidLeaves] = await Promise.all([
    prisma.employee.findMany({
      where: { companyId, status: { not: "TERMINATED" } },
      include: { department: { select: { name: true } } },
      orderBy: { employeeNumber: "asc" },
    }),
    prisma.leaveRequest.findMany({
      where: {
        companyId,
        type: "UNPAID",
        status: "APPROVED",
        startDate: { lte: monthEnd },
        endDate: { gte: monthStart },
      },
      select: { employeeId: true, startDate: true, endDate: true },
    }),
  ]);

  const unpaidDaysByEmployee = new Map<string, number>();
  for (const leave of unpaidLeaves) {
    const overlapStart = Math.max(
      leave.startDate.getTime(),
      monthStart.getTime(),
    );
    const overlapEnd = Math.min(leave.endDate.getTime(), monthEnd.getTime());
    const days = Math.max(
      0,
      Math.round((overlapEnd - overlapStart) / DAY_MS) + 1,
    );
    unpaidDaysByEmployee.set(
      leave.employeeId,
      (unpaidDaysByEmployee.get(leave.employeeId) ?? 0) + days,
    );
  }

  return employees.map((employee) => {
    const basicSalary = employee.basicSalary
      ? Number(employee.basicSalary)
      : 0;
    const allowances =
      (employee.housingAllowance ? Number(employee.housingAllowance) : 0) +
      (employee.transportationAllowance
        ? Number(employee.transportationAllowance)
        : 0) +
      (employee.mobileAllowance ? Number(employee.mobileAllowance) : 0) +
      (employee.foodAllowance ? Number(employee.foodAllowance) : 0) +
      (employee.otherAllowances ? Number(employee.otherAllowances) : 0);
    const unpaidLeaveDays = unpaidDaysByEmployee.get(employee.id) ?? 0;
    const deduction =
      Math.round((basicSalary / 30) * unpaidLeaveDays * 100) / 100;
    return {
      employeeId: employee.id,
      employeeNumber: employee.employeeNumber,
      name: `${employee.firstName} ${employee.lastName}`,
      departmentName: employee.department?.name ?? null,
      basicSalary,
      allowances,
      unpaidLeaveDays,
      deduction,
      net: Math.round((basicSalary + allowances - deduction) * 100) / 100,
    };
  });
}
