import { NextResponse } from "next/server";
import { isDbConfigured } from "@/lib/mongodb";
import { geoFrom, isBot, parseUserAgent, recordVisit, sourceFrom } from "@/lib/visitor.server";
import { getCurrentCustomer } from "@/lib/session.server";

const clean = (v, n) => (typeof v === "string" ? v.slice(0, n) : "");

// Page-view beacon from components/VisitTracker.js (navigator.sendBeacon, so
// the body arrives as text). Always answers 204 — counting must never break
// a page.
export async function POST(req) {
  if (!isDbConfigured()) return new NextResponse(null, { status: 204 });
  const ua = req.headers.get("user-agent") || "";
  if (isBot(ua)) return new NextResponse(null, { status: 204 });
  try {
    const body = JSON.parse((await req.text()).slice(0, 2000) || "{}");
    const path = clean(body.path, 200);
    if (!path.startsWith("/") || path.startsWith("/api")) return new NextResponse(null, { status: 204 });
    const vid = clean(body.vid, 40);
    const sid = clean(body.sid, 40);
    if (!/^[\w-]{8,40}$/.test(vid) || !/^[\w-]{8,40}$/.test(sid)) return new NextResponse(null, { status: 204 });
    const host = req.headers.get("host") || "";
    const customer = req.headers.get("cookie")?.includes("tj_session=") ? await getCurrentCustomer() : null;
    await recordVisit({
      at: new Date(),
      path,
      vid,
      sid,
      newSession: body.newSession === true,
      source: body.newSession ? sourceFrom(clean(body.ref, 300), clean(body.utm, 40), host) || "Direct / WhatsApp app" : "",
      ...geoFrom(req.headers),
      ...parseUserAgent(ua),
      screen: clean(body.screen, 15),
      lang: clean(req.headers.get("accept-language")?.split(",")[0], 15),
      ...(customer ? { customerId: customer._id } : {}),
    });
  } catch {
    // ignore malformed beacons
  }
  return new NextResponse(null, { status: 204 });
}
