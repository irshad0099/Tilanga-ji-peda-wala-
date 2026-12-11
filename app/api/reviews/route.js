import { NextResponse } from "next/server";
import { getCurrentCustomer } from "@/lib/session.server";
import { isDbConfigured } from "@/lib/mongodb";
import { cloudinaryConfig, isReviewPhotoId } from "@/lib/cloudinary.server";
import { ReviewError, createReview, reviewableOrder } from "@/lib/db/reviews.server";

// Body: { orderId, slug, rating: 1–5, text, photos: [{ id, w, h }] }.
// The review is saved as "pending"; it shows on the site once approved.
export async function POST(req) {
  if (!isDbConfigured()) return NextResponse.json({ error: "Abhi band hai." }, { status: 503 });
  const customer = await getCurrentCustomer();
  if (!customer) return NextResponse.json({ error: "Pehle login kariye." }, { status: 401 });
  const body = await req.json().catch(() => ({}));

  const rating = Number(body?.rating);
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    return NextResponse.json({ error: "1 se 5 star chuniye." }, { status: 400 });
  }
  const text = String(body?.text || "").replace(/\s+\n/g, "\n").trim().slice(0, 1000);
  const cfg = cloudinaryConfig();
  const rawPhotos = Array.isArray(body?.photos) ? body.photos.slice(0, 3) : [];
  if (rawPhotos.length && !cfg) return NextResponse.json({ error: "Photo upload abhi band hai." }, { status: 400 });
  if (rawPhotos.some((p) => !isReviewPhotoId(p?.id))) return NextResponse.json({ error: "Photo sahi se upload nahi hui. Dobara kariye." }, { status: 400 });
  const photos = rawPhotos.map((p) => ({ id: p.id, w: Math.round(Number(p.w)) || null, h: Math.round(Number(p.h)) || null }));

  try {
    const order = await reviewableOrder(body?.orderId, customer._id);
    const review = await createReview({ order, customer, slug: String(body?.slug || ""), rating, text, photos, cloud: cfg?.cloudName });
    return NextResponse.json({ review: { id: review._id, status: review.status } }, { status: 201 });
  } catch (err) {
    if (err instanceof ReviewError) return NextResponse.json({ error: err.message }, { status: 400 });
    throw err;
  }
}
