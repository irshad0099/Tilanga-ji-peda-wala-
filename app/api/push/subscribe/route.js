import { NextResponse } from "next/server";
import { getDb, isDbConfigured } from "@/lib/mongodb";
import { getCurrentCustomer } from "@/lib/session.server";

// Body: { token } — a Firebase Cloud Messaging token for this browser.
// Links it to the signed-in customer so order updates reach them.
export async function POST(req) {
  if (!isDbConfigured()) return NextResponse.json({ error: "Abhi band hai." }, { status: 503 });
  const customer = await getCurrentCustomer();
  if (!customer) return NextResponse.json({ error: "Pehle login kariye." }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  const token = String(body?.token || "");
  if (token.length < 20 || token.length > 500 || !/^[\w:.-]+$/.test(token)) {
    return NextResponse.json({ error: "Galat token." }, { status: 400 });
  }
  const db = await getDb();
  const col = db.collection("push_tokens");
  const now = new Date().toISOString();
  await col.updateOne(
    { _id: token },
    { $set: { customerId: customer._id, updatedAt: now, ua: String(req.headers.get("user-agent") || "").slice(0, 200) }, $setOnInsert: { createdAt: now } },
    { upsert: true }
  );
  // Keep at most 10 browsers per customer (newest first).
  const extra = await col.find({ customerId: customer._id }).sort({ updatedAt: -1 }).skip(10).project({ _id: 1 }).toArray();
  if (extra.length) await col.deleteMany({ _id: { $in: extra.map((x) => x._id) } });
  return NextResponse.json({ ok: true });
}
