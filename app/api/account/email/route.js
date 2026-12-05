import { NextResponse } from "next/server";
import { AccountError, ensureAccountIndexes, normalizeEmail, setCustomerEmail, validEmail } from "@/lib/db/customers.server";
import { getCurrentCustomer } from "@/lib/session.server";

// Body: { email } → adds/changes the signed-in customer's email.
export async function POST(req) {
  const c = await getCurrentCustomer();
  if (!c) return NextResponse.json({ error: "Pehle login kariye." }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  const email = normalizeEmail(body?.email);
  if (!validEmail(email)) return NextResponse.json({ error: "Sahi email daaliye.", field: "email" }, { status: 400 });
  try {
    await ensureAccountIndexes();
    await setCustomerEmail(c._id, email);
    return NextResponse.json({ ok: true, email });
  } catch (err) {
    if (err instanceof AccountError) return NextResponse.json({ error: err.message, field: err.field }, { status: 400 });
    throw err;
  }
}
