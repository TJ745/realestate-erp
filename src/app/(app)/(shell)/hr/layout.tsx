import { IdCard } from "lucide-react";

import { requirePermission } from "@/lib/auth/session";
import { HrNav } from "@/modules/hr/components/hr-nav";

export default async function HrLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  await requirePermission("hr:view");

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <div className="flex size-10 items-center justify-center rounded-lg bg-teal-500/10">
          <IdCard className="size-5 text-teal-400" />
        </div>
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">HR</h1>
          <p className="text-sm text-muted-foreground">
            Employees, departments, leave, attendance, and payroll preparation.
          </p>
        </div>
      </div>
      <HrNav />
      <div>{children}</div>
    </div>
  );
}
