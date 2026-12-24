import crypto from "node:crypto";
import { NextResponse, after } from "next/server";
import { getDb, isDbConfigured } from "@/lib/mongodb";
import { adminDeliveredMessage, pushOrderEvent, pushToAdmins } from "@/lib/push.server";

// Shiprocket → us: courier tracking updates (Shiprocket panel → Settings →
// API → Webhooks). Shiprocket sends our secret in the "x-api-key" header
// (SHIPROCKET_WEBHOOK_TOKEN). The URL deliberately avoids the word
// "shiprocket", which their webhook form rejects.
//
// What happens on each update, with nobody touching the admin:
//   - the order's tracking (status + scan history) is saved — the admin's
//     Shipping card and the customer's Track Order page show it;
//   - "Out for delivery" / "Delivered" also change the order status and send
//     the customer a push notification (once each); "Delivered" also reminds
//     the shop's devices to ask for a review on WhatsApp;
//   - undelivered / RTO / lost / damaged flags the order for the shop to call.

const PROBLEM = /UNDELIVERED|RTO|LOST|DAMAGED|DESTROYED|DISPOSED|CANCEL/;

function tokenOk(req) {
  const want = process.env.SHIPROCKET_WEBHOOK_TOKEN || "";
  const got = req.headers.get("x-api-key") || "";
  if (!want || got.length !== want.length) return false;
  return crypto.timingSafeEqual(Buffer.from(got), Buffer.from(want));
}

export async function POST(req) {
  if (!tokenOk(req)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!isDbConfigured()) return NextResponse.json({ error: "Database not configured" }, { status: 503 });

  const body = await req.json().catch(() => null);
  const awb = String(body?.awb || "").trim();
  // Shiprocket's "test" call and unknown shipments still get a 200, so the
  // webhook stays enabled.
  if (!awb) return NextResponse.json({ ok: true });

  const db = await getDb();
  const orders = db.collection("orders");
  const order = await orders.findOne({ "shipping.awb": awb });
  if (!order) return NextResponse.json({ ok: true });

  let status = String(body.current_status || body.shipment_status || "").trim();
  // Shiprocket has sent a delivered parcel with current_status still "OUT FOR
  // DELIVERY". Trust the status id (7 = delivered) or a DELIVERED scan too.
  const scans = Array.isArray(body.scans) ? body.scans : [];
  const deliveredScan = scans.some((s) => /^DELIVERED$/i.test(String(s["sr-status-label"] || "").trim()) || /^Delivered\b/i.test(String(s.activity || "").trim()));
  if (Number(body.current_status_id ?? body.shipment_status_id) === 7 || deliveredScan) status = "DELIVERED";
  const STATUS = status.toUpperCase();
  const events = scans
    .map((s) => ({ at: s.date, status: s["sr-status-label"] || s.activity || s.status, location: s.location }))
    .reverse() // newest first, like the admin's "Refresh tracking"
    .slice(0, 30);
  const now = new Date().toISOString();

  const set = {
    "shipping.trackStatus": status,
    "shipping.trackedAt": now,
    "shipping.trackSource": "webhook",
    updatedAt: now,
    ...(events.length ? { "shipping.events": events } : {}),
    ...(body.etd ? { "shipping.etd": String(body.etd).slice(0, 40) } : {}),
  };
  const history = [];
  let event = null;
  const finished = ["Delivered", "Cancelled"].includes(order.status);
  // A late, older update must not undo "Delivered" in the tracking box.
  if (finished && STATUS !== "DELIVERED") delete set["shipping.trackStatus"];

  if (STATUS === "DELIVERED") {
    if (order.status !== "Delivered") {
      Object.assign(set, { status: "Delivered", deliveredAt: now });
      history.push({ status: "Delivered", at: now, by: "Courier (Shiprocket)" });
    }
    event = "delivered";
  } else if (STATUS.includes("OUT FOR DELIVERY") && !finished) {
    if (order.status !== "Out for Delivery") {
      set.status = "Out for Delivery";
      history.push({ status: "Out for Delivery", at: now, by: "Courier (Shiprocket)" });
    }
    event = "out_for_delivery";
  } else if (PROBLEM.test(STATUS)) {
    set["shipping.problem"] = status;
    if (order.shipping?.problem !== status) history.push({ status: `Courier problem — ${status}`, at: now, by: "Courier (Shiprocket)" });
  }

  // Moving again (out for delivery / delivered) clears an earlier problem flag.
  const unset = event && order.shipping?.problem ? { $unset: { "shipping.problem": "" } } : {};
  await orders.updateOne({ _id: order._id }, { $set: set, ...unset, ...(history.length ? { $push: { statusHistory: { $each: history } } } : {}) });
  const justDelivered = event === "delivered" && order.status !== "Delivered";
  if (event) after(() => Promise.all([pushOrderEvent(order._id, event), justDelivered ? pushToAdmins(adminDeliveredMessage(order)) : null]));

  return NextResponse.json({ ok: true });
}
