// "Order mil gaya" email — server-only. Sent once per order, when the order
// is confirmed: right away for cash on delivery, after payment for online
// orders. The verify call and the Razorpay webhook can both confirm the same
// order, so a flag on the order makes sure only one of them sends.

import { getDb } from "@/lib/mongodb";
import { isMailConfigured, sendMail } from "@/lib/mail.server";
import { expectedDelivery } from "@/lib/eta";
import { formatRupees } from "@/lib/format";
import { SITE_URL } from "@/lib/seo";
import { reorderHref } from "@/lib/reorder";
import { phones, shop, whatsapp } from "@/lib/config";

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

const LEAF = "#2F4A1D";
const CREAM = "#FFF9EC";
const GOLD = "#C9A227";

function orderDate(iso) {
  return new Date(iso).toLocaleString("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" });
}

/** Subject, HTML and plain text for an order confirmation. */
export function orderConfirmationEmail(order) {
  const name = String(order.customer?.name || "").split(" ")[0] || "ji";
  const paid = order.paymentStatus === "paid";
  const track = `${SITE_URL}/track-order?id=${encodeURIComponent(order.id)}`;
  const account = `${SITE_URL}/account`;
  const eta = expectedDelivery(order);
  const wa = `https://wa.me/${whatsapp.number}?text=${encodeURIComponent(`Namaste, mera order ${order.id} hai.`)}`;
  const items = order.items || [];

  const rows = items
    .map(
      (i) => `<tr>
        <td style="padding:12px 0;border-bottom:1px solid #EFE4C8;vertical-align:top">
          <div style="font-weight:bold;color:#2b2b2b">${esc(i.name)}</div>
          <div style="font-size:13px;color:#777">${esc(i.weight || "")} &times; ${i.qty}</div>
        </td>
        <td style="padding:12px 0;border-bottom:1px solid #EFE4C8;text-align:right;vertical-align:top;font-weight:bold;color:#2b2b2b;white-space:nowrap">${formatRupees(i.price * i.qty)}</td>
      </tr>`
    )
    .join("");

  const payLine = paid
    ? `<span style="color:${LEAF};font-weight:bold">&#10003; Online payment ho gaya</span>`
    : `<span style="color:#9A5B00;font-weight:bold">Cash on Delivery &mdash; ${formatRupees(order.total)} delivery ke time dijiye</span>`;

  const html = `<!DOCTYPE html>
<html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Order ${esc(order.id)}</title></head>
<body style="margin:0;padding:0;background:#F3EBD7">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#F3EBD7;padding:24px 12px">
<tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:${CREAM};border-radius:18px;overflow:hidden;font-family:Arial,Helvetica,sans-serif;color:#2b2b2b">

  <tr><td align="center" style="padding:28px 24px 8px">
    <a href="${SITE_URL}" style="text-decoration:none"><img src="${SITE_URL}/images/brand/logo-tilangaji-v2.png" width="140" alt="Tilangaji" style="display:block;border:0;width:140px;height:auto"></a>
  </td></tr>

  <tr><td align="center" style="padding:8px 28px 0">
    <div style="display:inline-block;background:${LEAF};color:#fff;border-radius:999px;padding:6px 14px;font-size:13px;font-weight:bold">&#10003; Order confirm ho gaya</div>
    <h1 style="margin:16px 0 6px;font-size:24px;color:${LEAF}">Namaste ${esc(name)} ji, dhanyavaad!</h1>
    <p style="margin:0;font-size:15px;line-height:1.5;color:#555">Aapka order humein mil gaya hai. Peda taaza pack karke jaldi bhejenge.</p>
  </td></tr>

  <tr><td style="padding:22px 28px 0">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#fff;border:1px solid #EFE4C8;border-radius:14px">
      <tr><td style="padding:14px 18px">
        <div style="font-size:12px;color:#888;text-transform:uppercase;letter-spacing:1px">Order ID</div>
        <div style="font-size:20px;font-weight:bold;color:${LEAF}">${esc(order.id)}</div>
        <div style="font-size:13px;color:#777;margin-top:2px">${esc(orderDate(order.createdAt || order.date))}</div>
      </td>
      ${eta ? `<td style="padding:14px 18px;text-align:right">
        <div style="font-size:12px;color:#888;text-transform:uppercase;letter-spacing:1px">${esc(eta.label === "Expected delivery" ? "Kab tak pahunchega" : eta.label)}</div>
        <div style="font-size:15px;font-weight:bold;color:#2b2b2b">${esc(eta.text)}</div>
      </td>` : ""}</tr>
    </table>
  </td></tr>

  <tr><td style="padding:20px 28px 0">
    <div style="font-size:13px;font-weight:bold;color:${GOLD};text-transform:uppercase;letter-spacing:1.5px">Aapka order</div>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="font-size:15px">
      ${rows}
      <tr><td style="padding:10px 0 2px;color:#666">Saamaan</td><td style="padding:10px 0 2px;text-align:right;color:#666">${formatRupees(order.subtotal)}</td></tr>
      <tr><td style="padding:2px 0;color:#666">Delivery</td><td style="padding:2px 0;text-align:right;color:#666">${order.deliveryFee ? formatRupees(order.deliveryFee) : "Free"}</td></tr>
      ${order.discount > 0 ? `<tr><td style="padding:2px 0;color:${LEAF};font-weight:bold">Online payment discount</td><td style="padding:2px 0;text-align:right;color:${LEAF};font-weight:bold">&minus; ${formatRupees(order.discount)}</td></tr>` : ""}
      <tr><td style="padding:10px 0 0;font-size:17px;font-weight:bold;border-top:2px solid ${LEAF}">Kul</td><td style="padding:10px 0 0;text-align:right;font-size:17px;font-weight:bold;border-top:2px solid ${LEAF}">${formatRupees(order.total)}</td></tr>
    </table>
    <p style="margin:12px 0 0;font-size:14px">${payLine}</p>
  </td></tr>

  <tr><td style="padding:20px 28px 0">
    <div style="font-size:13px;font-weight:bold;color:${GOLD};text-transform:uppercase;letter-spacing:1.5px">Delivery ka pata</div>
    <p style="margin:6px 0 0;font-size:15px;line-height:1.5">
      <b>${esc(order.customer?.name)}</b> &middot; ${esc(order.customer?.phone)}<br>
      ${esc(order.customer?.address)}<br>Pincode ${esc(order.customer?.pincode)}
    </p>
    ${order.gift ? `<p style="margin:12px 0 0;padding:10px 14px;background:#FFF6D8;border-radius:10px;font-size:14px;line-height:1.5">&#127873; <b>Gift order:</b> parcel mein bill ya price nahi hoga.${order.gift.message ? `<br>Card par: &ldquo;${esc(order.gift.message)}&rdquo;` : ""}</p>` : ""}
  </td></tr>

  <tr><td align="center" style="padding:26px 28px 6px">
    <a href="${track}" style="display:inline-block;background:${LEAF};color:#fff;text-decoration:none;font-weight:bold;font-size:15px;padding:14px 26px;border-radius:10px">Order track kariye</a>
    <div style="margin-top:12px;font-size:14px"><a href="${account}" style="color:${LEAF};font-weight:bold">Mere saare orders dekhiye</a></div>
    <div style="margin-top:8px;font-size:13px;color:#6b6257">Agli baar ek tap mein yahi order: <a href="${SITE_URL}${reorderHref(order.items)}" style="color:${LEAF};font-weight:bold">Phir se order kariye</a></div>
  </td></tr>

  <tr><td style="padding:18px 28px 24px">
    <p style="margin:0;font-size:13px;line-height:1.5;color:#777;text-align:center">
      Courier book hote hi Track Order par courier ka naam aur tracking number dikhne lagega.<br>
      Kuch poochhna ho? <a href="${wa}" style="color:${LEAF};font-weight:bold">WhatsApp kariye</a> ya call kariye ${esc(phones[0] || "")}
    </p>
  </td></tr>

  <tr><td style="background:${LEAF};padding:16px 24px;text-align:center;color:#EADFBF;font-size:12px;line-height:1.6">
    <b style="color:#fff">${esc(shop.legalName)}</b><br>${esc(shop.address)}<br>
    <a href="${SITE_URL}" style="color:#fff">tilangaji.com</a>
  </td></tr>

</table>
</td></tr></table>
</body></html>`;

  const text = [
    `Namaste ${name} ji, dhanyavaad!`,
    `Aapka order ${order.id} confirm ho gaya hai.`,
    "",
    ...items.map((i) => `- ${i.name} (${i.weight || ""}) x ${i.qty}: ${formatRupees(i.price * i.qty)}`),
    `Delivery: ${order.deliveryFee ? formatRupees(order.deliveryFee) : "Free"}`,
    ...(order.discount > 0 ? [`Online payment discount: -${formatRupees(order.discount)}`] : []),
    `Kul: ${formatRupees(order.total)} (${paid ? "online payment ho gaya" : "Cash on Delivery"})`,
    eta ? `${eta.label}: ${eta.text}` : "",
    "",
    `Pata: ${order.customer?.name}, ${order.customer?.address}, ${order.customer?.pincode}`,
    ...(order.gift ? [`Gift order: parcel mein bill ya price nahi hoga.${order.gift.message ? ` Card par: "${order.gift.message}"` : ""}`] : []),
    `Track kariye: ${track}`,
    `Phir se order: ${SITE_URL}${reorderHref(order.items)}`,
    "",
    shop.legalName,
  ].join("\n");

  return { subject: `Order confirm: ${order.id} — Tilangaji`, html, text };
}

/**
 * Send the confirmation for this order if it hasn't been sent yet. Never
 * throws: an email problem must not break placing or paying for an order.
 */
export async function sendOrderConfirmation(orderId) {
  try {
    if (!isMailConfigured() || !orderId) return;
    const db = await getDb();
    const order = await db.collection("orders").findOne({ _id: orderId });
    if (!order || !["cod", "paid"].includes(order.paymentStatus)) return;
    const customer = order.customerId ? await db.collection("customers").findOne({ _id: order.customerId }, { projection: { email: 1 } }) : null;
    const to = customer?.email;
    if (!to) return;
    // Claim the send; whoever gets here second finds the flag already set.
    const claim = await db.collection("orders").updateOne(
      { _id: orderId, confirmationEmailAt: { $exists: false } },
      { $set: { confirmationEmailAt: new Date().toISOString() } }
    );
    if (!claim.modifiedCount) return;
    try {
      await sendMail({ to, ...orderConfirmationEmail(order) });
    } catch (err) {
      await db.collection("orders").updateOne({ _id: orderId }, { $unset: { confirmationEmailAt: "" } });
      throw err;
    }
  } catch (err) {
    console.error(`Order email failed for ${orderId}`, err?.message);
  }
}
