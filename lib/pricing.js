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

/** Delivery fee, online discount and total for a cart and payment method. */
export function orderTotals(subtotal, retail, payment) {
  const deliveryFee = subtotal > 0 && subtotal < retail.freeShippingAbove ? retail.flatShippingFee : 0;
  const offOnline = onlineDiscount(subtotal, retail);
  const discount = payment === "online" ? offOnline : 0;
  const full = subtotal + deliveryFee;
  return { deliveryFee, discount, offOnline, full, total: full - discount };
}

/** "5% off" / "5% off (₹30 tak)" — for badges. */
export function onlineDiscountLabel(retail) {
  const pct = Number(retail?.onlineDiscountPercent) || 0;
  if (pct <= 0) return "";
  const max = Number(retail?.onlineDiscountMax) || 0;
  return max > 0 ? `${pct}% off (₹${max} tak)` : `${pct}% off`;
}
