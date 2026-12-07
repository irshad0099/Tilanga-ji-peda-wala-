import { NextResponse } from "next/server";
import { lookupPincode } from "@/lib/pincode.server";
import { estimateDelivery } from "@/lib/shipping";

// GET /api/pincode?code=802160 — checkout uses this to catch a wrong pincode
// while the customer is typing. Public: a pincode is not personal data.
export async function GET(req) {
  const code = new URL(req.url).searchParams.get("code") || "";
  if (!/^[1-9]\d{5}$/.test(code)) return NextResponse.json({ valid: false });
  const info = await lookupPincode(code);
  const biharByIndiaPost = info.valid ? /bihar/i.test(info.state) : null;
  return NextResponse.json({
    ...info,
    deliverable: info.valid === false ? false : Boolean(estimateDelivery(code)) && biharByIndiaPost !== false,
  });
}
