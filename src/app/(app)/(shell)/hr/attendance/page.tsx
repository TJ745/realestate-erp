import type { Metadata } from "next";
import { Suspense } from "react";

import { hasPermission, requirePermission } from "@/lib/auth/session";
import { prisma } from "@/lib/db";
import { AttendanceGrid } from "@/modules/hr/components/attendance-grid";
import type { AttendanceCell } from "@/modules/hr/types";

export const metadata: Metadata = { title: "Attendance" };

function normalizeDay(input: string | undefined): { key: string; date: Date } {
  const parsed = input ? new Date(input) : new Date();
  const valid = Number.isNaN(parsed.getTime()) ? new Date() : parsed;
  const date = new Date(
    Date.UTC(valid.getUTCFullYear(), valid.getUTCMonth(), valid.getUTCDate()),
  );
  return { key: date.toISOString().slice(0, 10), date };
}

export default async function AttendancePage({
  searchParams,
}: {
  searchParams: Promise<{ date?: string }>;
}) {
  const ctx = await requirePermission("hr:view");
  const companyId = ctx.membership.companyId;
  const { date: rawDate } = await searchParams;
  const { key, date } = normalizeDay(rawDate);

  const [employees, records] = await Promise.all([
    prisma.employee.findMany({
      where: { companyId, status: { not: "TERMINATED" } },
      select: { id: true, firstName: true, lastName: true, jobTitle: true },
      orderBy: { firstName: "asc" },
    }),
    prisma.attendanceRecord.findMany({
      where: { companyId, date },
    }),
  ]);

  const recordByEmployee = new Map(records.map((r) => [r.employeeId, r]));
  const cells: AttendanceCell[] = employees.map((employee) => {
    const record = recordByEmployee.get(employee.id);
    return {
      employeeId: employee.id,
      employeeName: `${employee.firstName} ${employee.lastName}`,
      jobTitle: employee.jobTitle,
      status: record?.status ?? null,
      checkIn: record?.checkIn ?? null,
      checkOut: record?.checkOut ?? null,
    };
  });

  return (
    <Suspense>
      <AttendanceGrid
        date={key}
        cells={cells}
        canUpdate={hasPermission(ctx, "hr:update")}
      />
    </Suspense>
  );
}
