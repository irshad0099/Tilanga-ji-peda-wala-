// ---------------------------------------------------------------------------
// SHOP CONFIG — offline defaults for shop details, WhatsApp and shipping.
// The live values are stored in MongoDB and editable from the admin dashboard; these are
// only the fallback / seed defaults.
//
// Online payments go through Razorpay. Its keys are secrets, so they live in
// environment variables (RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET,
// RAZORPAY_WEBHOOK_SECRET), not in this file. See .env.local.example.
// ---------------------------------------------------------------------------

export const shop = {
  legalName: "Tilanga Ji Ka Mashahur Peda Dukan",
  shortName: "Tilanga Ji",
  address: "Sakaddi Bazaar, Ara–Patna Highway, Bhojpur, Bihar 802160",
  // GSTIN is printed on invoices when set. Leave "" to hide the line.
  gstin: "10ASBPR5880N1ZE",
  email: "orders@tilangaji.example",
  // Stable "cid" link to the real Google Maps listing — used for the
  // "Read reviews on Google" button. Safe to reuse forever even if the
  // listing's name/address ever changes.
  googleMapsUrl: "https://www.google.com/maps?cid=16251555030627548466",
};

export const whatsapp = {
  // Digits only, country code included, no + or spaces.
  number: "919123414885",
};

export const phones = ["+91 91234 14885"];

// Grievance Officer (Consumer Protection (E-Commerce) Rules, 2020): named on
// the Terms and Contact pages once filled in. Leave name "" to hide.
export const grievance = {
  name: "",
  email: "",
};

// Retail shipping rule (per-order, in rupees).
export const retail = {
  freeShippingAbove: 599,
  flatShippingFee: 79,
  // Paying online (every order now): this % off the products, at most this many rupees.
  onlineDiscountPercent: 5,
  onlineDiscountMax: 30,
  // Biggest online order in kg (bigger ones go to WhatsApp); 0 = no limit.
  maxOrderKg: 20,
};
