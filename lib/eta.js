// "When will it arrive?" for an order — shared by Track Order and My Orders.
// Once a courier is booked the admin saves Shiprocket's estimate
// (shipping.etd); before that it's worked out from the pincode's delivery
// window. Couriers give a day, never an hour.

import { estimateDelivery } from "@/lib/shipping";

const fmt = (d) => d.toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short", timeZone: "Asia/Kolkata" });

function addDays(iso, n) {
  const d = new Date(iso);
  d.setDate(d.getDate() + n);
  return d;
}

/** { label, text } or null when there's nothing useful to say. */
export function expectedDelivery(order) {
  if (!order || order.status === "Cancelled") return null;
  if (["awaiting_payment", "failed"].includes(order.paymentStatus)) return null;
  if (order.status === "Delivered") {
    const at = order.deliveredAt || order.updatedAt;
    return { label: "Delivered", text: at ? fmt(new Date(at)) : "Delivered" };
  }
  const etd = order.shipping?.etd;
  if (etd) {
    const d = new Date(etd);
    return { label: "Expected delivery", text: Number.isNaN(d.getTime()) ? etd : fmt(d) };
  }
  if (order.shipping?.provider === "local") return { label: "Expected delivery", text: "Today" };
  const win = estimateDelivery(order.customer?.pincode || "");
  if (!win || !order.createdAt) return null;
  // Orders placed after 4 pm are packed the next morning.
  const hourIST = Number(new Date(order.createdAt).toLocaleString("en-US", { hour: "numeric", hour12: false, timeZone: "Asia/Kolkata" }));
  const shift = hourIST >= 16 ? 1 : 0;
  const from = addDays(order.createdAt, win.minDays + shift);
  const to = addDays(order.createdAt, win.maxDays + shift);
  const text = fmt(from) === fmt(to) ? fmt(to) : `${fmt(from)} – ${fmt(to)}`;
  return { label: "Expected delivery", text };
}
