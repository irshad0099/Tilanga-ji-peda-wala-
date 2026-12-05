// First-party visit counting — server-only. One document per page view in
// `visits`: page, source, approximate place (from Vercel's geo headers, never
// the IP itself), device/OS/browser parsed from the user agent. Read by the
// admin dashboard's Visitors page. Kept 180 days.

import { getDb } from "@/lib/mongodb";

const BOT = /bot|crawl|spider|slurp|preview|facebookexternalhit|whatsapp\/|headless|lighthouse|pingdom|uptime|monitor|curl|wget|python|axios|node-fetch|vercel/i;

export function isBot(ua) {
  return !ua || BOT.test(ua);
}

export function parseUserAgent(ua = "") {
  const tablet = /ipad|tablet|(android(?!.*mobile))/i.test(ua);
  const mobile = !tablet && /mobi|iphone|android/i.test(ua);
  const device = tablet ? "Tablet" : mobile ? "Mobile" : "Desktop";
  const os = /android/i.test(ua)
    ? "Android"
    : /iphone|ipad|ipod/i.test(ua)
      ? "iOS"
      : /windows/i.test(ua)
        ? "Windows"
        : /mac os x|macintosh/i.test(ua)
          ? "macOS"
          : /cros/i.test(ua)
            ? "ChromeOS"
            : /linux/i.test(ua)
              ? "Linux"
              : "Other";
  const browser = /edg\//i.test(ua)
    ? "Edge"
    : /samsungbrowser/i.test(ua)
      ? "Samsung Internet"
      : /opr\/|opera/i.test(ua)
        ? "Opera"
        : /fbav|fban|instagram/i.test(ua)
          ? "Facebook/Instagram app"
          : /chrome|crios/i.test(ua)
            ? "Chrome"
            : /firefox|fxios/i.test(ua)
              ? "Firefox"
              : /safari/i.test(ua)
                ? "Safari"
                : "Other";
  // Phone maker where the user agent names it (Android only — iPhones are "Apple").
  let brand = "";
  if (/iphone|ipad/i.test(ua)) brand = "Apple";
  else {
    const m = ua.match(/;\s*(SM-|Redmi|Mi |POCO|M\d{4}|CPH|RMX|vivo|V\d{4}|moto|Infinix|TECNO|itel|Nokia|OnePlus|IN\d{4}|Pixel|realme|OPPO|LAVA)/i);
    if (m) {
      const t = m[1].toLowerCase();
      brand =
        t.startsWith("sm-") ? "Samsung"
        : /redmi|mi |poco|^m\d/.test(t) ? "Xiaomi/Redmi"
        : /cph|oppo/.test(t) ? "Oppo"
        : /rmx|realme/.test(t) ? "Realme"
        : /vivo|^v\d/.test(t) ? "Vivo"
        : t.startsWith("moto") ? "Motorola"
        : /oneplus|^in\d/.test(t) ? "OnePlus"
        : t === "pixel" ? "Google Pixel"
        : m[1];
    }
  }
  return { device, os, browser, brand };
}

const INDIA_STATES = {
  AN: "Andaman & Nicobar", AP: "Andhra Pradesh", AR: "Arunachal Pradesh", AS: "Assam", BR: "Bihar", CH: "Chandigarh",
  CT: "Chhattisgarh", CG: "Chhattisgarh", DN: "Dadra & Nagar Haveli and Daman & Diu", DH: "Dadra & Nagar Haveli and Daman & Diu",
  DD: "Dadra & Nagar Haveli and Daman & Diu", DL: "Delhi", GA: "Goa", GJ: "Gujarat", HR: "Haryana", HP: "Himachal Pradesh",
  JK: "Jammu & Kashmir", JH: "Jharkhand", KA: "Karnataka", KL: "Kerala", LA: "Ladakh", LD: "Lakshadweep", MP: "Madhya Pradesh",
  MH: "Maharashtra", MN: "Manipur", ML: "Meghalaya", MZ: "Mizoram", NL: "Nagaland", OR: "Odisha", OD: "Odisha", PY: "Puducherry",
  PB: "Punjab", RJ: "Rajasthan", SK: "Sikkim", TN: "Tamil Nadu", TG: "Telangana", TS: "Telangana", TR: "Tripura", UP: "Uttar Pradesh",
  UT: "Uttarakhand", UK: "Uttarakhand", WB: "West Bengal",
};

function decode(v) {
  try {
    return decodeURIComponent(v || "");
  } catch {
    return v || "";
  }
}

/** Approximate place from Vercel's request headers (empty when run locally). */
export function geoFrom(headers) {
  const country = headers.get("x-vercel-ip-country") || "";
  const regionCode = headers.get("x-vercel-ip-country-region") || "";
  const city = decode(headers.get("x-vercel-ip-city"));
  const state = country === "IN" ? INDIA_STATES[regionCode] || regionCode : regionCode;
  return { country, state, city };
}

/** Where the visitor came from, as a friendly name. */
export function sourceFrom(referrer, utm, ownHost) {
  if (utm) return utm.slice(0, 40);
  if (!referrer) return "Direct / WhatsApp app";
  let host = "";
  try {
    host = new URL(referrer).hostname.replace(/^www\./, "");
  } catch {
    return "Other";
  }
  if (ownHost && host === ownHost.replace(/^www\./, "")) return "";
  if (/google\./.test(host)) return "Google";
  if (/bing\.|duckduckgo|yahoo/.test(host)) return "Other search";
  if (/whatsapp|wa\.me/.test(host)) return "WhatsApp";
  if (/facebook|fb\.|m\.facebook/.test(host)) return "Facebook";
  if (/instagram/.test(host)) return "Instagram";
  if (/youtube|youtu\.be/.test(host)) return "YouTube";
  if (/t\.co|twitter|x\.com/.test(host)) return "X / Twitter";
  return host.slice(0, 60);
}

let indexed = false;
export async function recordVisit(doc) {
  const db = await getDb();
  if (!indexed) {
    await Promise.all([
      db.collection("visits").createIndex({ at: 1 }, { expireAfterSeconds: 180 * 86_400 }),
      db.collection("visits").createIndex({ vid: 1, at: -1 }),
    ]).catch(() => {});
    indexed = true;
  }
  await db.collection("visits").insertOne(doc);
}
