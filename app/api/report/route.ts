import { NextRequest, NextResponse } from "next/server";
import { reportSchema } from "@/lib/validation";
import { checkRateLimit, getClientIp } from "@/lib/rateLimit";

/**
 * MVP abuse-report endpoint. It validates and rate-limits the report,
 * then logs it server-side. In production, wire this to an email/Slack
 * webhook or a lightweight "Reports" collection reviewed by a human.
 * We intentionally do not build a full moderation dashboard for MVP.
 */
export async function POST(req: NextRequest) {
  const ip = getClientIp(req.headers);
  const rate = await checkRateLimit({ key: `report:${ip}`, limit: 5, windowSeconds: 60 * 60 });
  if (!rate.allowed) {
    return NextResponse.json({ error: "Please try again later.", code: "RATE_LIMITED" }, { status: 429 });
  }

  const body = await req.json().catch(() => null);
  const parsed = reportSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Please fill out the report form.", code: "VALIDATION_ERROR" }, { status: 400 });
  }

  // eslint-disable-next-line no-console
  console.warn("[memory-room] abuse report received", {
    shareSlug: parsed.data.shareSlug,
    reason: parsed.data.reason,
    at: new Date().toISOString(),
  });

  return NextResponse.json({ received: true });
}
