// Push notifications through Firebase Cloud Messaging (HTTP v1) — server-only.
// Needs FIREBASE_SERVICE_ACCOUNT (base64 JSON with project_id, client_email,
// private_key). Browsers that said "Allow" are stored in `push_tokens`
// ({ _id: fcmToken, customerId }). Nothing here ever throws to the caller:
// a push problem must never break an order.
//
// The admin dashboard keeps a copy of this file (lib/push.js) for the
// status-change notifications — change both together.

import crypto from "node:crypto";
import { getDb } from "@/lib/mongodb";

const SITE = "https://tilangaji.com";
const ICON = `${SITE}/icons/icon-192.png?v=3`;

function serviceAccount() {
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT;
  if (!raw) return null;
  try {
    const sa = JSON.parse(Buffer.from(raw, "base64").toString("utf8"));
    return sa.project_id && sa.client_email && sa.private_key ? sa : null;
  } catch {
    return null;
  }
}

export function isPushConfigured() {
  return Boolean(serviceAccount());
}

let cached = { token: "", exp: 0 };
async function accessToken(sa) {
  if (cached.token && cached.exp > Date.now() + 60_000) return cached.token;
  const now = Math.floor(Date.now() / 1000);
  const b64 = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
  const unsigned = `${b64({ alg: "RS256", typ: "JWT" })}.${b64({
    iss: sa.client_email,
    scope: "https://www.googleapis.com/auth/firebase.messaging",
    aud: "https://oauth2.googleapis.com/token",
    iat: now,
    exp: now + 3600,
  })}`;
  const jwt = `${unsigned}.${crypto.sign("RSA-SHA256", Buffer.from(unsigned), sa.private_key).toString("base64url")}`;
  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: `grant_type=${encodeURIComponent("urn:ietf:params:oauth:grant-type:jwt-bearer")}&assertion=${jwt}`,
  });
  const j = await res.json();
  if (!res.ok || !j.access_token) throw new Error(`Google token ${res.status}`);
  cached = { token: j.access_token, exp: Date.now() + (j.expires_in || 3600) * 1000 };
  return cached.token;
}

/** Send one notification to every browser of a customer. Returns how many got it. */
export async function pushToCustomer(customerId, msg) {
  if (!customerId) return 0;
  return sendToTokens("push_tokens", { customerId }, msg);
}

/**
 * The shop staff's own browsers (registered from the admin dashboard,
 * admin.tilangaji.com, into "admin_push_tokens") — e.g. "new order".
 */
export async function pushToAdmins(msg) {
  return sendToTokens("admin_push_tokens", {}, msg);
}

async function sendToTokens(collection, query, { title, body, url = "/", tag }) {
  try {
    const sa = serviceAccount();
    if (!sa) return 0;
    const db = await getDb();
    const tokens = await db.collection(collection).find(query).project({ _id: 1 }).limit(20).toArray();
    if (!tokens.length) return 0;
    const bearer = await accessToken(sa);
    const link = url.startsWith("http") ? url : `${SITE}${url}`;
    let sent = 0;
    await Promise.all(
      tokens.map(async ({ _id: token }) => {
        const res = await fetch(`https://fcm.googleapis.com/v1/projects/${sa.project_id}/messages:send`, {
          method: "POST",
          headers: { Authorization: `Bearer ${bearer}`, "Content-Type": "application/json" },
          body: JSON.stringify({
            message: {
              token,
              // Data only: our own service worker (public/sw.js) shows it.
              data: { title, body, url: link, icon: ICON, tag: tag || "" },
              webpush: { headers: { Urgency: "high", TTL: "86400" } },
            },
          }),
        });
        if (res.ok) return void sent++;
        const err = await res.json().catch(() => ({}));
        const code = err?.error?.details?.find?.((d) => d.errorCode)?.errorCode || err?.error?.status;
        // The browser unsubscribed or the token is stale — forget it.
        if (res.status === 404 || code === "UNREGISTERED" || code === "INVALID_ARGUMENT") {
          await db.collection(collection).deleteOne({ _id: token });
        } else {
          console.error("Push failed", res.status, code);
        }
      })
    );
    return sent;
  } catch (err) {
    console.error("Push error", err?.message);
    return 0;
  }
}

const ADMIN_SITE = "https://admin.tilangaji.com";

/** "🛒 Naya order" for the shop's admin devices. */
export function adminNewOrderMessage(order) {
  const id = order.id || order._id;
  const items = (order.items || []).map((i) => `${i.qty}× ${i.weight || i.name}`).join(", ");
  const pay = order.paymentStatus === "paid" ? "Online paid" : "COD";
  const c = order.customer || {};
  return {
    title: `🛒 Naya order ${id} · ₹${order.total} ${pay}`,
    body: [c.name, items, c.pincode].filter(Boolean).join(" · "),
    url: `${ADMIN_SITE}/orders/${encodeURIComponent(id)}`,
    tag: `new-order-${id}`,
  };
}

/**
 * The courier delivered an order: the shop's devices get a reminder that opens
 * the order in the admin, where one tap sends the review request on WhatsApp.
 */
export function adminDeliveredMessage(order) {
  const id = order.id || order._id;
  return {
    title: `✅ Deliver ho gaya: ${id}`,
    body: `${order.customer?.name || "Grahak"} ko peda mil gaya. Tap karke WhatsApp par review maangiye.`,
    url: `${ADMIN_SITE}/orders/${encodeURIComponent(id)}`,
    tag: `delivered-${id}`,
  };
}

/** The message for each step of an order's journey. */
export function orderPushMessage(order, event) {
  const id = order.id || order._id;
  const name = String(order.customer?.name || "").split(" ")[0];
  const hi = name ? `${name} ji, ` : "";
  const url = `/track-order?id=${encodeURIComponent(id)}`;
  const courier = order.shipping?.courier;
  const msgs = {
    confirmed: { title: `✅ Order confirm: ${id}`, body: `${hi}aapka order mil gaya. Peda taaza pack karke jaldi bhejenge.` },
    preparing: { title: "🍬 Peda pack ho raha hai", body: `${hi}aapka order ${id} dukaan par taaza pack ho raha hai.` },
    shipped: {
      title: "🚚 Courier ko de diya gaya",
      body: `${hi}order ${id}${courier ? ` ${courier} se` : ""} nikal gaya hai.${order.shipping?.awb ? ` Tracking: ${order.shipping.awb}` : ""}`,
    },
    out_for_delivery: { title: "🛵 Aaj pahunchega!", body: `${hi}aapka peda (order ${id}) delivery ke liye nikal chuka hai.` },
    delivered: { title: "🎉 Peda pahunch gaya! Kaisa laga?", body: `${hi}1 minute mein review dijiye, peda ki photo bhi laga sakte hain. Yahan tap kariye.` },
    cancelled: { title: `Order cancel: ${id}`, body: `${hi}aapka order ${id} cancel ho gaya hai. Kuch poochhna ho to WhatsApp kariye.` },
  };
  const m = msgs[event];
  // "Delivered" asks for a review, so it opens the review page.
  const link = event === "delivered" ? `/review/${encodeURIComponent(id)}` : url;
  return m ? { ...m, url: link, tag: `order-${id}` } : null;
}

/**
 * Notify the customer about an order step, once per step (a flag on the
 * order stops repeats, e.g. the verify call and the webhook both confirming).
 */
export async function pushOrderEvent(orderId, event) {
  try {
    if (!isPushConfigured() || !orderId) return;
    const db = await getDb();
    const flag = `push.${event}`;
    const order = await db.collection("orders").findOneAndUpdate(
      { _id: orderId, customerId: { $exists: true }, [flag]: { $exists: false } },
      { $set: { [flag]: new Date().toISOString() } },
      { returnDocument: "after" }
    );
    if (!order) return;
    const msg = orderPushMessage(order, event);
    await Promise.all([
      msg ? pushToCustomer(order.customerId, msg) : null,
      // A confirmed order (COD placed or online paid) also rings the shop.
      event === "confirmed" ? pushToAdmins(adminNewOrderMessage(order)) : null,
    ]);
  } catch (err) {
    console.error("Order push error", err?.message);
  }
}
