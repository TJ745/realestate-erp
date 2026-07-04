"use client";

import { Download, Printer } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function ReportToolbar({
  report,
  ranged,
  canExport,
}: {
  report: string;
  ranged: boolean;
  canExport: boolean;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  function setParam(key: string, value: string) {
    const params = new URLSearchParams(searchParams);
    if (value) params.set(key, value);
    else params.delete(key);
    router.replace(`${pathname}?${params.toString()}`);
  }

  const exportHref = `/api/reports/${report}?${searchParams.toString()}`;

  return (
    <div className="flex flex-wrap items-end justify-between gap-3 print:hidden">
      {ranged ? (
        <div className="flex flex-wrap items-end gap-3">
          <div className="space-y-1">
            <Label htmlFor="report-from" className="text-xs">
              From
            </Label>
            <Input
              id="report-from"
              type="date"
              value={searchParams.get("from") ?? ""}
              onChange={(e) => setParam("from", e.target.value)}
              className="h-8 w-40"
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor="report-to" className="text-xs">
              To
            </Label>
            <Input
              id="report-to"
              type="date"
              value={searchParams.get("to") ?? ""}
              onChange={(e) => setParam("to", e.target.value)}
              className="h-8 w-40"
            />
          </div>
        </div>
      ) : (
        <div />
      )}
      <div className="flex gap-2">
        <Button variant="outline" size="sm" onClick={() => window.print()}>
          <Printer className="size-4" />
          Print / PDF
        </Button>
        {canExport && (
          <Button size="sm" asChild>
            <a href={exportHref} download>
              <Download className="size-4" />
              Export CSV
            </a>
          </Button>
        )}
      </div>
    </div>
  );
}
