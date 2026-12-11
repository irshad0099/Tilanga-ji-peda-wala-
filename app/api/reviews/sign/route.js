import { NextResponse } from "next/server";
import { getCurrentCustomer } from "@/lib/session.server";
import { signReviewUpload } from "@/lib/cloudinary.server";
import { ReviewError, reviewableOrder } from "@/lib/db/reviews.server";

// Body: { orderId }. Signs one photo upload to Cloudinary for a customer
// reviewing their own delivered order.
export async function POST(req) {
  const customer = await getCurrentCustomer();
  if (!customer) return NextResponse.json({ error: "Pehle login kariye." }, { status: 401 });
  const { orderId } = await req.json().catch(() => ({}));
  try {
    await reviewableOrder(orderId, customer._id);
  } catch (err) {
    if (err instanceof ReviewError) return NextResponse.json({ error: err.message }, { status: 403 });
    throw err;
  }
  const signed = signReviewUpload();
  if (!signed) return NextResponse.json({ error: "Photo upload abhi band hai." }, { status: 503 });
  return NextResponse.json(signed);
}
