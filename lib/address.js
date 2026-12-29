// The delivery address, in parts (like Flipkart's form), shared by the
// checkout page and the server so both check it the same way.
//
// An order keeps the parts (house, area, landmark, city, state, altPhone,
// addressType, workName) and also `address`: house, area and landmark joined
// into one line. Admin, Shiprocket, the invoice and old orders read
// `address` + `city` + `pincode`, so they keep working.

export const STATE = "Bihar"; // we deliver within Bihar only

export const EMPTY_ADDRESS = {
  house: "",
  area: "",
  landmark: "",
  city: "",
  altPhone: "",
  addressType: "home",
  workName: "",
};

const clean = (v, max) => String(v ?? "").replace(/\s+/g, " ").trim().slice(0, max);

/** The parts, tidied up (spaces squeezed, lengths capped, digits only in phones). */
export function tidyAddress(raw = {}) {
  return {
    house: clean(raw.house, 120),
    area: clean(raw.area, 120),
    landmark: clean(raw.landmark, 100),
    city: clean(raw.city, 60),
    altPhone: String(raw.altPhone ?? "").replace(/\D/g, "").slice(-10),
    addressType: raw.addressType === "work" ? "work" : "home",
    workName: raw.addressType === "work" ? clean(raw.workName, 80) : "",
  };
}

/** House, area and landmark as one line: "12, Shiv Gali, Nawada, near Shiv Mandir". */
export function joinAddress({ house, area, landmark }) {
  return [house, area, landmark ? `near ${landmark.replace(/^(near|paas)\s+/i, "")}` : ""].filter(Boolean).join(", ");
}

/** One line for showing an order's address anywhere: address, city. */
export function addressLine(c = {}) {
  const city = c.city && !String(c.address || "").toLowerCase().includes(c.city.toLowerCase()) ? c.city : "";
  return [c.address, city].filter(Boolean).join(", ");
}

/**
 * Problems with the address parts, as { field: message } (empty = fine).
 * `phone` is the main number, so the second one can't be the same.
 */
export function addressErrors(a, phone = "") {
  const e = {};
  if (a.house.length < 3) e.house = "Makaan no., building ya gali likhiye.";
  if (a.area.length < 3) e.area = "Mohalla, area ya colony likhiye.";
  if (a.city.length < 2) e.city = "Sheher / zila likhiye.";
  if (a.altPhone && !/^[6-9]\d{9}$/.test(a.altPhone)) e.altPhone = "Doosra number 10 ank ka sahi daaliye, ya khaali chhodiye.";
  else if (a.altPhone && a.altPhone === phone) e.altPhone = "Doosra number pehle wale se alag hona chahiye.";
  return e;
}
