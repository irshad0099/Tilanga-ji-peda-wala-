// Server-side checkout rules. The browser only sends which products, which
// pack size and how many — every price, the delivery fee and the total are worked out here from
// the live menu and settings, so a tampered request can't change what's paid.

import { getAllProducts } from "@/lib/db/products.server";
import { getSettings } from "@/lib/db/settings.server";
import { findPack, packLabel } from "@/lib/packs";
import { isBiharPincode } from "@/lib/shipping";
import { cartKg, isOverKgLimit, maxOrderKg, orderTotals } from "@/lib/pricing";
import { lookupPincode } from "@/lib/pincode.server";
import { STATE, addressErrors, joinAddress, tidyAddress } from "@/lib/address";

export class CheckoutError extends Error {}

const MAX_LINES = 20;
const MAX_QTY = 50;

export async function priceCart(rawItems, payment = "cod") {
  if (!Array.isArray(rawItems) || rawItems.length === 0) {
    throw new CheckoutError("Your cart is empty.");
  }
  if (rawItems.length > MAX_LINES) throw new CheckoutError("Too many items in one order.");

  const [products, settings] = await Promise.all([getAllProducts(), getSettings()]);
  const items = rawItems.map(({ slug, boxes, qty }) => {
    const product = products.find((p) => p.slug === slug);
    if (!product || !product.deliverable) {
      throw new CheckoutError("One of the items in your cart can't be delivered. Please remove it and try again.");
    }
    if (product.inStock === false) {
      throw new CheckoutError(`${product.name} is sold out today. Please remove it and try again.`);
    }
    const n = Number(qty);
    if (!Number.isInteger(n) || n < 1 || n > MAX_QTY) throw new CheckoutError("Invalid quantity in cart.");
    const pack = findPack(product, boxes);
    if (!pack) throw new CheckoutError("That pack size isn't available any more. Please update your cart.");
    return {
      slug: product.slug,
      boxes: pack.boxes,
      name: product.name,
      price: pack.price,
      weight: pack.boxes === 1 ? product.weight : `${packLabel(pack.boxes)} × ${product.weight}`,
      image: product.image,
      qty: n,
    };
  });

  const kg = cartKg(items);
  if (isOverKgLimit(kg, settings.retail)) {
    throw new CheckoutError(
      `Ek online order mein ${maxOrderKg(settings.retail)} kg tak hi mangaa sakte hain (aapke cart mein ${kg} kg hai). Isse bada order WhatsApp par kariye.`
    );
  }
  const subtotal = items.reduce((sum, i) => sum + i.price * i.qty, 0);
  const { deliveryFee, discount, total } = orderTotals(subtotal, settings.retail, payment);
  return { items, subtotal, deliveryFee, discount, total };
}

/**
 * Checks a (format-valid, Bihar-range) pincode against India Post. Returns an
 * error message, or "" when it's fine or India Post couldn't be reached.
 */
export async function checkPincode(pincode) {
  const info = await lookupPincode(pincode);
  if (info.valid === false) return "Ye pincode India Post mein nahi mila. Apna sahi pincode daaliye.";
  if (info.valid && !/bihar/i.test(info.state)) return `Ye pincode ${info.state} ka hai — abhi hum sirf Bihar mein delivery karte hain.`;
  return "";
}

/**
 * The delivery details from the checkout form, checked and tidied. The
 * address comes in parts (see lib/address.js); `address` is built from them.
 * A page opened before the parts existed still sends one `address` line, so
 * that is accepted too.
 */
export function validateCustomer(raw) {
  const name = String(raw?.name || "").replace(/\s+/g, " ").trim();
  const phone = String(raw?.phone || "").replace(/\D/g, "");
  const pincode = String(raw?.pincode || "").replace(/\D/g, "");
  const errors = {};
  let c;
  if (raw && "house" in raw) {
    const parts = tidyAddress(raw);
    Object.assign(errors, addressErrors(parts, phone));
    c = { name, phone, ...parts, state: STATE, address: joinAddress(parts), pincode };
    // Leave out the empty optional parts.
    for (const k of ["landmark", "altPhone", "workName"]) if (!c[k]) delete c[k];
  } else {
    c = { name, phone, address: String(raw?.address || "").trim(), pincode };
    if (c.address.length < 10 || c.address.length > 300) errors.address = "Enter your full delivery address.";
  }
  if (!name || name.length > 80) errors.name = "Enter your name.";
  if (!/^[6-9]\d{9}$/.test(phone)) errors.phone = "Enter a valid 10-digit mobile number.";
  if (!/^[1-9]\d{5}$/.test(c.pincode)) errors.pincode = "Enter a valid 6-digit pincode.";
  else if (!isBiharPincode(c.pincode)) errors.pincode = "Sorry — we deliver within Bihar only for now.";
  return { customer: c, errors };
}
