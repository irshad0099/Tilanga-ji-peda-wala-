import { NextResponse } from "next/server";
import { publicCustomer } from "@/lib/db/customers.server";
import { getCurrentCustomer } from "@/lib/session.server";

// Who is signed in (or null) — used by checkout to pre-fill the form.
export async function GET() {
  const c = await getCurrentCustomer();
  return NextResponse.json({ customer: publicCustomer(c) }, { headers: { "Cache-Control": "no-store" } });
}
