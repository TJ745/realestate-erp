import { NextResponse, type NextRequest } from "next/server";

import { env } from "@/lib/env";
import { runLeaseExpirySweep } from "@/modules/automation/engine";

/**
 * Scheduled-automation entry point. Called by server.js on an interval
 * (in-process secret via globalThis) or by an external cron with
 * `x-automation-secret: $AUTOMATION_SECRET`.
 */
export async function POST(request: NextRequest) {
  const provided = request.headers.get("x-automation-secret");
  const inProcessSecret = (
    globalThis as { __automationSecret?: string }
  ).__automationSecret;
  const expected = env.AUTOMATION_SECRET || inProcessSecret;

  if (!expected || provided !== expected) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const result = await runLeaseExpirySweep();
  return NextResponse.json({ ok: true, ...result });
}
