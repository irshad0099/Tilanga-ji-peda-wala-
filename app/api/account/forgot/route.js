import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { getDb, isDbConfigured } from "@/lib/mongodb";
import { AccountError, createPasswordReset, ensureAccountIndexes, normalizeEmail, validEmail } from "@/lib/db/customers.server";
import { isMailConfigured, resetPasswordEmail, sendMail } from "@/lib/mail.server";
import { SITE_URL } from "@/lib/seo";

const MAX_TRIES_PER_HOUR = 10;

// One device may check at most MAX_TRIES_PER_HOUR emails an hour, so nobody
// can run through a list of emails to see who has an account. Only a hash of
// the IP is kept, and it expires after an hour.
async function tooManyTries(req) {
  const ip = (req.headers.get("x-forwarded-for") || "").split(",")[0].trim() || "unknown";
  const key = crypto.createHash("sha256").update(`forgot:${ip}`).digest("hex");
  const col = (await getDb()).collection("forgot_attempts");
  await col.createIndex({ at: 1 }, { expireAfterSeconds: 3600 });
  const since = new Date(Date.now() - 3_600_000);
  if ((await col.countDocuments({ key, at: { $gte: since } })) >= MAX_TRIES_PER_HOUR) return true;
  await col.insertOne({ key, at: new Date() });
  return false;
}

// Body: { email } → emails a one-time reset link, or says no account uses it.
export async function POST(req) {
  if (!isDbConfigured() || !isMailConfigured()) {
    return NextResponse.json({ error: "Email se reset abhi chalu nahi hai. Dukaan ko WhatsApp kariye.", unavailable: true }, { status: 503 });
  }
  const body = await req.json().catch(() => ({}));
  const email = normalizeEmail(body?.email);
  if (!validEmail(email)) return NextResponse.json({ error: "Sahi email daaliye.", field: "email" }, { status: 400 });
  try {
    if (await tooManyTries(req)) {
      return NextResponse.json({ error: "Bahut baar koshish ho gayi. 1 ghante baad dobara kariye.", field: "email" }, { status: 429 });
    }
    await ensureAccountIndexes();
    const reset = await createPasswordReset(email);
    // Never build the link from the request Host header (it can be forged).
    const origin = process.env.NODE_ENV === "production" ? SITE_URL : new URL(req.url).origin;
    const link = `${origin}/reset-password?token=${encodeURIComponent(reset.token)}`;
    await sendMail({ to: email, ...resetPasswordEmail({ name: reset.customer.name, link, minutes: reset.minutes }) });
  } catch (err) {
    if (err instanceof AccountError) return NextResponse.json({ error: err.message, field: err.field }, { status: 404 });
    console.error("Password reset email failed", err?.message);
    return NextResponse.json({ error: "Email nahi ja paaya. Thodi der baad dobara kariye." }, { status: 502 });
  }
  return NextResponse.json({ ok: true });
}
