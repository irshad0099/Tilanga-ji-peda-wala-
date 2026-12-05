import { NextResponse } from "next/server";
import { isDbConfigured } from "@/lib/mongodb";
import { createPasswordReset, ensureAccountIndexes, normalizeEmail, validEmail } from "@/lib/db/customers.server";
import { isMailConfigured, resetPasswordEmail, sendMail } from "@/lib/mail.server";
import { SITE_URL } from "@/lib/seo";

// Body: { email } → emails a one-time reset link if an account uses it.
// Always gives the same answer, so nobody can find out which emails exist.
export async function POST(req) {
  if (!isDbConfigured() || !isMailConfigured()) {
    return NextResponse.json({ error: "Email se reset abhi chalu nahi hai. Dukaan ko WhatsApp kariye.", unavailable: true }, { status: 503 });
  }
  const body = await req.json().catch(() => ({}));
  const email = normalizeEmail(body?.email);
  if (!validEmail(email)) return NextResponse.json({ error: "Sahi email daaliye.", field: "email" }, { status: 400 });
  try {
    await ensureAccountIndexes();
    const reset = await createPasswordReset(email);
    if (reset) {
      // Never build the link from the request Host header (it can be forged).
      const origin = process.env.NODE_ENV === "production" ? SITE_URL : new URL(req.url).origin;
      const link = `${origin}/reset-password?token=${encodeURIComponent(reset.token)}`;
      await sendMail({ to: email, ...resetPasswordEmail({ name: reset.customer.name, link, minutes: reset.minutes }) });
    }
  } catch (err) {
    console.error("Password reset email failed", err?.message);
    return NextResponse.json({ error: "Email nahi ja paaya. Thodi der baad dobara kariye." }, { status: 502 });
  }
  return NextResponse.json({ ok: true });
}
