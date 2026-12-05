import { NextResponse } from "next/server";
import { isDbConfigured } from "@/lib/mongodb";
import { AccountError, checkPassword, resetPasswordWithToken } from "@/lib/db/customers.server";
import { startSession } from "@/lib/session.server";

// Body: { token, password } → sets the new password and signs in.
export async function POST(req) {
  if (!isDbConfigured()) return NextResponse.json({ error: "Abhi band hai. Dukaan ko call kariye." }, { status: 503 });
  const body = await req.json().catch(() => ({}));
  const pwError = checkPassword(body?.password);
  if (pwError) return NextResponse.json({ error: pwError, field: "password" }, { status: 400 });
  try {
    const c = await resetPasswordWithToken(body?.token, body.password);
    if (c) await startSession(c._id);
    return NextResponse.json({ ok: true });
  } catch (err) {
    if (err instanceof AccountError) return NextResponse.json({ error: err.message, field: err.field }, { status: 400 });
    throw err;
  }
}
