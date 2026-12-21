// Order money maths shared by the browser (cart, checkout) and the server
// (lib/db/checkout.server.js), so what the customer sees is what is charged.
//
// Online-payment discount (COD is switched off now, so every order gets it): a COD parcel costs the shop about ₹50 more at the
// courier (COD fee) and risks coming back unpaid (RTO), so a small discount
// for paying online pays for itself. It is a percentage of the products'
// price (not delivery), capped in rupees — both set in retail settings.

export function onlineDiscount(subtotal, retail) {
  const pct = Number(retail?.onlineDiscountPercent) || 0;
  const max = Number(retail?.onlineDiscountMax) || 0;
  if (pct <= 0 || !(subtotal > 0)) return 0;
  const off = Math.round((subtotal * pct) / 100);
  return max > 0 ? Math.min(off, max) : off;
}

/** Kilos of peda in one box, read from the last "1 kg" / "500 g" in a label. */
function kgInLabel(weight) {
  const m = [...String(weight || "").matchAll(/(\d+(?:\.\d+)?)\s*(kg|g)\b/gi)].pop();
  if (!m) return 1;
  return Number(m[1]) / (m[2].toLowerCase() === "g" ? 1000 : 1);
}

/** Total kilos in a cart: boxes per pack × packs × box weight, per line. */
export function cartKg(items) {
  const kg = (items || []).reduce((s, i) => s + (Number(i.boxes) || 1) * (Number(i.qty) || 1) * kgInLabel(i.weight), 0);
  return Math.round(kg * 100) / 100;
}

/** Largest online order in kg (retail.maxOrderKg); 0 = no limit. */
export function maxOrderKg(retail) {
  return Number(retail?.maxOrderKg) || 0;
}

export function isOverKgLimit(kg, retail) {
  const max = maxOrderKg(retail);
  return max > 0 && kg > max;
}

/**
 * Bulk price: from retail.bulkFromKg kilos up, the products cost
 * retail.bulkPricePerKg a kilo. Returns the rupees saved (0 when off).
 */
export function bulkDiscount(subtotal, kg, retail) {
  const rate = Number(retail?.bulkPricePerKg) || 0;
  const from = Number(retail?.bulkFromKg) || 0;
  if (rate <= 0 || !(kg > 0) || kg < from) return 0;
  return Math.max(0, subtotal - Math.round(kg * rate));
}

/** Delivery fee, bulk and online discounts, and total for a cart. Pass the cart's kilos for bulk pricing. */
export function orderTotals(subtotal, retail, payment, kg = 0) {
  const deliveryFee = subtotal > 0 && subtotal < retail.freeShippingAbove ? retail.flatShippingFee : 0;
  const bulkOff = bulkDiscount(subtotal, kg, retail);
  const offOnline = onlineDiscount(subtotal - bulkOff, retail);
  const discount = payment === "online" ? offOnline : 0;
  const full = subtotal + deliveryFee;
  return { deliveryFee, bulkOff, discount, offOnline, full, total: full - bulkOff - discount };
}

/** "5% off" / "5% off (₹30 tak)" — for badges. */
export function onlineDiscountLabel(retail) {
  const pct = Number(retail?.onlineDiscountPercent) || 0;
  if (pct <= 0) return "";
  const max = Number(retail?.onlineDiscountMax) || 0;
  return max > 0 ? `${pct}% off (₹${max} tak)` : `${pct}% off`;
}
