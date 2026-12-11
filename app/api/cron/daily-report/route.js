import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { isDbConfigured } from "@/lib/mongodb";
import { isMailConfigured, sendMail } from "@/lib/mail.server";
import { buildDailyReport } from "@/lib/dailyReport.server";

// Vercel cron (vercel.json) calls this every evening with
// "Authorization: Bearer <CRON_SECRET>". The report goes to REPORT_EMAIL
// (one or more addresses, comma-separated).
// ?preview=1 returns the email as a web page instead of sending it.
export const dynamic = "force-dynamic";

function authorized(req) {
  const secret = process.env.CRON_SECRET || "";
  const got = req.headers.get("authorization") || "";
  const want = `Bearer ${secret}`;
  return Boolean(secret) && got.length === want.length && crypto.timingSafeEqual(Buffer.from(got), Buffer.from(want));
}

export async function GET(req) {
  if (!authorized(req)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!isDbConfigured()) return NextResponse.json({ error: "Database not configured" }, { status: 503 });
  const report = await buildDailyReport();
  if (new URL(req.url).searchParams.get("preview")) {
    return new Response(report.html, { headers: { "Content-Type": "text/html; charset=utf-8" } });
  }
  const to = String(process.env.REPORT_EMAIL || "").split(",").map((s) => s.trim()).filter(Boolean);
  if (!to.length || !isMailConfigured()) return NextResponse.json({ error: "REPORT_EMAIL or email not configured" }, { status: 503 });
  for (const address of to) await sendMail({ to: address, subject: report.subject, html: report.html, text: report.text });
  return NextResponse.json({ ok: true, sent: to.length, subject: report.subject });
}
