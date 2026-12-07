// Is this a real Indian pincode, and where is it? Asks India Post's free
// public API (api.postalpincode.in) and remembers the answer in MongoDB, so
// each pincode is looked up once a month at most.
//
// Returns { valid: true, district, state, places } for a real pincode,
// { valid: false } when India Post has no such pincode, or { valid: null }
// when India Post couldn't be reached — callers then let the order through
// (the shop still checks the address before shipping).

import { getDb, isDbConfigured } from "@/lib/mongodb";

const COLLECTION = "pincodes";
const GOOD_FOR_MS = 30 * 24 * 3600 * 1000;
const BAD_FOR_MS = 24 * 3600 * 1000;

async function askIndiaPost(code) {
  try {
    const res = await fetch(`https://api.postalpincode.in/pincode/${code}`, {
      signal: AbortSignal.timeout(5000),
      cache: "no-store",
    });
    if (!res.ok) return { valid: null };
    const data = await res.json();
    const r = Array.isArray(data) ? data[0] : null;
    const offices = Array.isArray(r?.PostOffice) ? r.PostOffice : [];
    if (r?.Status === "Success" && offices.length) {
      return {
        valid: true,
        district: offices[0].District || "",
        state: offices[0].State || "",
        places: offices.map((o) => o.Name).filter(Boolean).slice(0, 8),
      };
    }
    if (r?.Status === "Error" || (r?.Status === "Success" && !offices.length)) return { valid: false };
    return { valid: null };
  } catch {
    return { valid: null };
  }
}

export async function lookupPincode(pincode) {
  const code = String(pincode || "").trim();
  if (!/^[1-9]\d{5}$/.test(code)) return { valid: false };

  const col = isDbConfigured() ? (await getDb()).collection(COLLECTION) : null;
  if (col) {
    const hit = await col.findOne({ _id: code }).catch(() => null);
    if (hit && hit.until > Date.now()) return hit.info;
  }

  const info = await askIndiaPost(code);
  if (col && info.valid !== null) {
    const until = Date.now() + (info.valid ? GOOD_FOR_MS : BAD_FOR_MS);
    await col.updateOne({ _id: code }, { $set: { info, until } }, { upsert: true }).catch(() => {});
  }
  return info;
}
