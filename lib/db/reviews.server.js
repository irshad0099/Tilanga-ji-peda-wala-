// Product reviews. Only a signed-in customer whose order was delivered can
// review the products in that order (one review per product per order), and
// every review waits for the shop to approve it in the admin dashboard
// before it shows on the website.
//
// { _id: "R-…", slug, productName, orderId, customerId, name, rating (1–5),
//   text, photos: [{ id, w, h }], cloud, status: "pending" | "approved" | "hidden",
//   createdAt, moderatedAt?, moderatedBy?, team? }
//
// team: true — written by someone who works with the shop. It is kept for the
// admin but never shown on the website, and never counts in the rating, the
// review count, the customer photos or the data Google reads.

import crypto from "node:crypto";
import { unstable_cache } from "next/cache";
import { getDb, isDbConfigured } from "@/lib/mongodb";

const COLLECTION = "reviews";
export class ReviewError extends Error {}

let indexed = false;
async function col() {
  const c = (await getDb()).collection(COLLECTION);
  if (!indexed) {
    indexed = true;
    await Promise.all([
      c.createIndex({ orderId: 1, slug: 1 }, { unique: true }),
      c.createIndex({ slug: 1, status: 1, createdAt: -1 }),
      c.createIndex({ status: 1, createdAt: -1 }),
    ]).catch(() => {
      indexed = false;
    });
  }
  return c;
}

/** "Pappu Yadav" → "Pappu Y." — enough to feel real, not a full name online. */
export function publicName(name) {
  const parts = String(name || "").trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "Customer";
  const first = parts[0].charAt(0).toUpperCase() + parts[0].slice(1);
  return parts.length > 1 ? `${first} ${parts[parts.length - 1].charAt(0).toUpperCase()}.` : first;
}

/** The customer's own delivered order, or a ReviewError saying why not. */
export async function reviewableOrder(orderId, customerId) {
  const order = await (await getDb()).collection("orders").findOne({ _id: String(orderId || ""), customerId });
  if (!order) throw new ReviewError("Ye order aapke account mein nahi mila.");
  if (order.status !== "Delivered") throw new ReviewError("Order deliver hone ke baad hi review de sakte hain.");
  return order;
}

export async function reviewsForOrder(orderId, customerId) {
  return (await col()).find({ orderId, customerId }).toArray();
}

/** orderIds that already have at least one review from this customer. */
export async function reviewedOrderIds(customerId) {
  if (!isDbConfigured()) return new Set();
  const ids = await (await col()).distinct("orderId", { customerId }).catch(() => []);
  return new Set(ids);
}

export async function createReview({ order, customer, slug, rating, text, photos, cloud }) {
  const item = (order.items || []).find((i) => i.slug === slug);
  if (!item) throw new ReviewError("Ye product is order mein nahi hai.");
  const doc = {
    _id: `R-${crypto.randomBytes(6).toString("hex")}`,
    slug,
    productName: item.name,
    orderId: order._id,
    customerId: customer._id,
    name: publicName(customer.name || order.customer?.name),
    rating,
    text,
    photos,
    cloud: photos.length ? cloud : null,
    status: "pending",
    createdAt: new Date().toISOString(),
  };
  try {
    await (await col()).insertOne(doc);
  } catch (err) {
    if (err?.code === 11000) throw new ReviewError("Is product ka review aap pehle hi de chuke hain.");
    throw err;
  }
  return doc;
}

// ---- Public (approved only) -------------------------------------------------

async function readProductReviews(slug) {
  const c = await col();
  const [stats] = await c
    .aggregate([
      { $match: { slug, status: "approved", team: { $ne: true } } },
      { $group: { _id: null, count: { $sum: 1 }, avg: { $avg: "$rating" }, r: { $push: "$rating" } } },
    ])
    .toArray();
  const dist = [5, 4, 3, 2, 1].map((n) => (stats?.r || []).filter((x) => x === n).length);
  const list = await c
    // Only real customers on the public page: a team review would make the
    // section look like it has reviews when no customer has written one yet.
    .find({ slug, status: "approved", team: { $ne: true } }, { projection: { customerId: 0, orderId: 0, moderatedBy: 0 } })
    .sort({ createdAt: -1 })
    .limit(30)
    .toArray();
  const photos = list.flatMap((r) => (r.photos || []).map((p) => ({ ...p, cloud: r.cloud, reviewId: r._id }))).slice(0, 16);
  return {
    count: stats?.count || 0,
    avg: stats ? Math.round(stats.avg * 10) / 10 : 0,
    dist,
    list: list.map((r) => ({ ...r, id: r._id })),
    photos,
  };
}

const readCached = unstable_cache(readProductReviews, ["product-reviews-v3"], { tags: ["reviews"], revalidate: 600 });

export async function getProductReviews(slug) {
  const empty = { count: 0, avg: 0, dist: [0, 0, 0, 0, 0], list: [], photos: [] };
  if (!isDbConfigured()) return empty;
  try {
    return await readCached(slug);
  } catch {
    return empty;
  }
}
