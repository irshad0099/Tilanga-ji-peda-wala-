import { NextResponse } from "next/server";
import { isDbConfigured } from "@/lib/mongodb";
import { AccountError, checkPassword, createCustomer, ensureAccountIndexes, normalizePhone, publicCustomer, validPhone } from "@/lib/db/customers.server";
import { startSession } from "@/lib/session.server";

// Body: { name, phone, email?, address, pincode, password } → creates the
// account and signs in.
export async function POST(req) {
  if (!isDbConfigured()) return NextResponse.json({ error: "Sign up abhi band hai. Dukaan ko call kariye." }, { status: 503 });
  const body = await req.json().catch(() => ({}));
  const name = String(body?.name || "").trim();
  const phone = normalizePhone(body?.phone);
  if (!name || name.length > 80) return NextResponse.json({ error: "Apna naam daaliye.", field: "name" }, { status: 400 });
  if (!validPhone(phone)) return NextResponse.json({ error: "10 ank ka sahi mobile number daaliye.", field: "phone" }, { status: 400 });
  const email = String(body?.email || "").trim().toLowerCase().slice(0, 120);
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return NextResponse.json({ error: "Email sahi nahi lag raha.", field: "email" }, { status: 400 });
  const address = String(body?.address || "").trim();
  const pincode = String(body?.pincode || "").replace(/\D/g, "");
  if (address.length < 10 || address.length > 300) return NextResponse.json({ error: "Poora pata daaliye.", field: "address" }, { status: 400 });
  if (!/^[1-9]\d{5}$/.test(pincode)) return NextResponse.json({ error: "6 ank ka sahi pincode daaliye.", field: "pincode" }, { status: 400 });
  const pwError = checkPassword(body?.password);
  if (pwError) return NextResponse.json({ error: pwError, field: "password" }, { status: 400 });
  try {
    await ensureAccountIndexes();
    const c = await createCustomer({ name, phone, password: body.password, email, address, pincode });
    await startSession(c._id);
    return NextResponse.json({ customer: publicCustomer(c) }, { status: 201 });
  } catch (err) {
    if (err instanceof AccountError) return NextResponse.json({ error: err.message, field: err.field }, { status: 400 });
    throw err;
  }
}
