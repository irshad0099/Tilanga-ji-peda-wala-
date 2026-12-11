// The evening report emailed to the shop: today's orders and sales, what
// still needs packing or shipping, courier problems and new reviews.
// Sent by a Vercel cron (vercel.json) to REPORT_EMAIL.

import { getDb } from "@/lib/mongodb";
import { formatRupees } from "@/lib/format";

const ADMIN = "https://admin.tilangaji.com";
const LEAF = "#2F4A1D";
const GOLD = "#B8862B";
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

/** Start and end (UTC ISO strings) of the current day in India. */
function istDay(now = new Date()) {
  const ist = new Date(now.getTime() + 5.5 * 3600 * 1000);
  const start = new Date(Date.UTC(ist.getUTCFullYear(), ist.getUTCMonth(), ist.getUTCDate()) - 5.5 * 3600 * 1000);
  const end = new Date(start.getTime() + 24 * 3600 * 1000);
  return { start: start.toISOString(), end: end.toISOString(), label: start.toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata", weekday: "long", day: "numeric", month: "long" }) };
}

export async function buildDailyReport(now = new Date()) {
  const db = await getDb();
  const orders = db.collection("orders");
  const { start, end, label } = istDay(now);
  const inDay = { $gte: start, $lt: end };
  const confirmed = { paymentStatus: { $in: ["paid", "cod"] } };

  const [today, cancelledToday, deliveredToday, open, problems, unpaid, pendingReviews, newReviews] = await Promise.all([
    orders.find({ createdAt: inDay, ...confirmed, status: { $ne: "Cancelled" } }).sort({ createdAt: 1 }).toArray(),
    orders.countDocuments({ createdAt: inDay, status: "Cancelled" }),
    orders.countDocuments({ deliveredAt: inDay }),
    orders.find({ ...confirmed, status: { $in: ["Placed", "Preparing", "Out for Delivery"] } }).sort({ createdAt: 1 }).limit(50).toArray(),
    orders.find({ "shipping.problem": { $exists: true }, status: { $nin: ["Delivered", "Cancelled"] } }).limit(20).toArray(),
    orders.countDocuments({ createdAt: inDay, paymentStatus: { $in: ["awaiting_payment", "failed"] } }),
    db.collection("reviews").countDocuments({ status: "pending" }),
    db.collection("reviews").countDocuments({ createdAt: inDay }),
  ]);

  const revenue = today.reduce((s, o) => s + (o.total || 0), 0);
  const online = today.filter((o) => o.paymentStatus === "paid");
  const cod = today.filter((o) => o.paymentStatus === "cod");
  const byStatus = (s) => open.filter((o) => o.status === s);
  const toPack = byStatus("Placed");
  const age = (o) => {
    const h = Math.round((now - new Date(o.createdAt)) / 3600000);
    return h < 48 ? `${h} ghante pehle` : `${Math.round(h / 24)} din pehle`;
  };

  const row = (o, extra = "") =>
    `<tr><td style="padding:6px 8px;border-bottom:1px solid #eee"><a href="${ADMIN}/orders/${esc(o._id)}" style="color:${LEAF};font-weight:bold">${esc(o._id)}</a></td>` +
    `<td style="padding:6px 8px;border-bottom:1px solid #eee">${esc(o.customer?.name)}<br><span style="color:#888;font-size:12px">${esc(o.customer?.pincode)}</span></td>` +
    `<td style="padding:6px 8px;border-bottom:1px solid #eee;text-align:right">${formatRupees(o.total)}<br><span style="color:#888;font-size:12px">${o.paymentStatus === "paid" ? "Online" : "COD"}</span></td>` +
    `<td style="padding:6px 8px;border-bottom:1px solid #eee;color:#888;font-size:12px">${extra}</td></tr>`;
  const table = (list, extra) =>
    `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="font-size:14px;border-collapse:collapse">${list.map((o) => row(o, extra(o))).join("")}</table>`;
  const stat = (n, l) => `<td style="padding:10px;text-align:center;background:#FBF6E4;border-radius:10px"><div style="font-size:22px;font-weight:bold;color:${LEAF}">${n}</div><div style="font-size:12px;color:#666">${l}</div></td>`;
  const h = (t) => `<div style="margin:22px 0 8px;font-size:13px;font-weight:bold;color:${GOLD};text-transform:uppercase;letter-spacing:1.5px">${t}</div>`;

  const html = `<!doctype html><html><body style="margin:0;background:#F4EEDC;font-family:Arial,Helvetica,sans-serif;color:#2b2b2b">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:20px 10px">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:#fff;border-radius:16px;overflow:hidden">
<tr><td style="background:${LEAF};color:#fff;padding:18px 24px"><div style="font-size:20px;font-weight:bold">Tilangaji · Aaj ki report</div><div style="font-size:13px;color:#EADFBF">${esc(label)}</div></td></tr>
<tr><td style="padding:18px 24px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="6"><tr>
${stat(today.length, "Aaj ke order")}${stat(formatRupees(revenue), "Aaj ki bikri")}${stat(deliveredToday, "Aaj delivered")}${stat(toPack.length, "Pack karne baaki")}
</tr></table>
<p style="margin:10px 0 0;font-size:13px;color:#666">Online: ${online.length} (${formatRupees(online.reduce((s, o) => s + o.total, 0))}) · COD: ${cod.length} (${formatRupees(cod.reduce((s, o) => s + o.total, 0))})${cancelledToday ? ` · Cancel: ${cancelledToday}` : ""}${unpaid ? ` · Adhoore online payment: ${unpaid}` : ""}</p>

${problems.length ? h("⚠️ Courier problem — customer ko call kariye") + table(problems, (o) => esc(o.shipping?.problem)) : ""}
${toPack.length ? h(`📦 Naye order — pack karke bhejiye (${toPack.length})`) + table(toPack, (o) => age(o)) : h("📦 Naye order") + `<p style="margin:0;font-size:14px;color:#666">Koi naya order pack karne ke liye baaki nahi. 👍</p>`}
${byStatus("Preparing").length ? h(`🍬 Preparing (${byStatus("Preparing").length})`) + table(byStatus("Preparing"), (o) => (o.shipping?.awb ? `AWB ${esc(o.shipping.awb)}` : "Courier book nahi")) : ""}
${byStatus("Out for Delivery").length ? h(`🛵 Raste mein (${byStatus("Out for Delivery").length})`) + table(byStatus("Out for Delivery"), (o) => esc(o.shipping?.trackStatus || (o.shipping?.provider === "local" ? "Apni delivery" : ""))) : ""}
${h("⭐ Reviews")}<p style="margin:0;font-size:14px">${newReviews} naye aaj · <b>${pendingReviews}</b> approval ke liye baaki${pendingReviews ? ` — <a href="${ADMIN}/reviews" style="color:${LEAF};font-weight:bold">approve kariye</a>` : ""}</p>

<p style="margin:26px 0 4px;text-align:center"><a href="${ADMIN}" style="display:inline-block;background:${LEAF};color:#fff;text-decoration:none;font-weight:bold;padding:12px 24px;border-radius:10px">Admin dashboard kholiye</a></p>
</td></tr></table></td></tr></table></body></html>`;

  const text = [
    `Tilangaji — aaj ki report (${label})`,
    `Aaj ke order: ${today.length} · Bikri: ${formatRupees(revenue)} · Delivered: ${deliveredToday}`,
    `Online ${online.length} · COD ${cod.length}${cancelledToday ? ` · Cancel ${cancelledToday}` : ""}`,
    `Pack karne baaki: ${toPack.length} · Preparing: ${byStatus("Preparing").length} · Raste mein: ${byStatus("Out for Delivery").length}`,
    problems.length ? `Courier problem: ${problems.map((o) => o._id).join(", ")}` : "",
    `Reviews approval ke liye: ${pendingReviews}`,
    ADMIN,
  ].filter(Boolean).join("\n");

  return {
    subject: `Tilangaji report: ${today.length} order · ${formatRupees(revenue)}${toPack.length ? ` · ${toPack.length} pack karne baaki` : ""}`,
    html,
    text,
  };
}
