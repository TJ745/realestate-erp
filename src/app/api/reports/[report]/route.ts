import { NextResponse, type NextRequest } from "next/server";

import { getSessionContext, hasPermission } from "@/lib/auth/session";
import { toCsv } from "@/lib/csv";
import { getReportData, isReportId } from "@/modules/reports/queries";

function parseDate(value: string | null): Date | undefined {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return undefined;
  const date = new Date(`${value}T00:00:00.000Z`);
  return Number.isNaN(date.getTime()) ? undefined : date;
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ report: string }> },
) {
  const { report } = await params;
  if (!isReportId(report)) {
    return NextResponse.json({ error: "Unknown report" }, { status: 404 });
  }
  const ctx = await getSessionContext();
  if (!ctx?.membership) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!hasPermission(ctx, "report:export")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const search = request.nextUrl.searchParams;
  const data = await getReportData(
    report,
    ctx.membership.companyId,
    ctx.membership.company.currency,
    { from: parseDate(search.get("from")), to: parseDate(search.get("to")) },
  );

  const csv = toCsv(
    data.columns.map((c) => c.label),
    data.rows.map((row) =>
      data.columns.map((c) => row[c.key] ?? null),
    ),
  );

  const stamp = new Date().toISOString().slice(0, 10);
  // UTF-8 BOM so Excel opens the file with correct encoding.
  return new NextResponse(`﻿${csv}`, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${report}-${stamp}.csv"`,
    },
  });
}
