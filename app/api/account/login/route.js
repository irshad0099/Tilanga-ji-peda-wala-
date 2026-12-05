import { NextResponse } from "next/server";
import { isDbConfigured } from "@/lib/mongodb";
import { AccountError, authenticate, normalizePhone, publicCustomer, validPhone } from "@/lib/db/customers.server";
import { startSession } from "@/lib/session.server";

// Body: { phone, password } → sets the session cookie.
export async function POST(req) {
  if (!isDbConfigured()) return NextResponse.json({ error: "Login abhi band hai. Dukaan ko call kariye." }, { status: 503 });
  const body = await req.json().catch(() => ({}));
  const phone = normalizePhone(body?.phone);
  if (!validPhone(phone)) return NextResponse.json({ error: "10 ank ka sahi mobile number daaliye.", field: "phone" }, { status: 400 });
  try {
    const c = await authenticate(phone, body?.password);
    await startSession(c._id);
    return NextResponse.json({ customer: publicCustomer(c) });
  } catch (err) {
    if (err instanceof AccountError) return NextResponse.json({ error: err.message, field: err.field }, { status: 400 });
    throw err;
  }
}
