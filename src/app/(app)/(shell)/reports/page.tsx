import type { Metadata } from "next";
import {
  ArrowRight,
  BarChart3,
  Building,
  Handshake,
  ReceiptText,
  Scale,
  Users,
} from "lucide-react";
import Link from "next/link";

import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { requirePermission } from "@/lib/auth/session";
import { REPORTS, type ReportId } from "@/modules/reports/queries";

export const metadata: Metadata = { title: "Reports" };

const ICONS: Record<ReportId, React.ComponentType<{ className?: string }>> = {
  "profit-loss": Scale,
  revenue: BarChart3,
  occupancy: Building,
  sales: Handshake,
  agents: Users,
  expenses: ReceiptText,
};

export default async function ReportsPage() {
  await requirePermission("report:view");

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <div className="flex size-10 items-center justify-center rounded-lg bg-indigo-500/10">
          <BarChart3 className="size-5 text-indigo-400" />
        </div>
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Reports</h1>
          <p className="text-sm text-muted-foreground">
            Live views over your data — export as CSV (opens in Excel) or
            print to PDF.
          </p>
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {(Object.keys(REPORTS) as ReportId[]).map((id) => {
          const report = REPORTS[id];
          const Icon = ICONS[id];
          return (
            <Link key={id} href={`/reports/${id}`} className="group">
              <Card className="h-full transition-colors group-hover:border-indigo-400/40">
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div className="flex size-9 items-center justify-center rounded-lg bg-indigo-500/10">
                      <Icon className="size-4.5 text-indigo-400" />
                    </div>
                    <ArrowRight className="size-4 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100" />
                  </div>
                  <CardTitle className="text-base">{report.title}</CardTitle>
                  <CardDescription>{report.description}</CardDescription>
                </CardHeader>
              </Card>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
