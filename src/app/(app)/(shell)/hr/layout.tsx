import { requirePermission } from "@/lib/auth/session";
import { HrNav } from "@/modules/hr/components/hr-nav";

export default async function HrLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  await requirePermission("hr:view");

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">HR</h1>
        <p className="text-sm text-muted-foreground">
          Employees, departments, leave, attendance, and payroll preparation.
        </p>
      </div>
      <HrNav />
      <div>{children}</div>
    </div>
  );
}
