// Cloudinary (free plan) holds the photos customers attach to reviews.
// Config comes from CLOUDINARY_URL ("cloudinary://KEY:SECRET@CLOUD", shown on
// the Cloudinary dashboard as "API environment variable") or from the three
// CLOUDINARY_CLOUD_NAME / CLOUDINARY_API_KEY / CLOUDINARY_API_SECRET values.
// Without it, reviews still work — just without photos.
//
// Photos go straight from the customer's phone to Cloudinary (not through our
// server); we only sign each upload, so nobody can upload without a delivered
// order, and Cloudinary shrinks every photo to at most 1600 px on arrival.

import crypto from "node:crypto";

export const REVIEW_FOLDER = "tilangaji/reviews";
const INCOMING = "c_limit,w_1600,h_1600";
const FORMATS = "jpg,jpeg,png,webp,heic,heif";

export function cloudinaryConfig() {
  const url = process.env.CLOUDINARY_URL || "";
  const m = url.match(/^cloudinary:\/\/([^:]+):([^@]+)@(.+)$/);
  const cfg = m
    ? { apiKey: m[1], apiSecret: m[2], cloudName: m[3].trim() }
    : {
        cloudName: process.env.CLOUDINARY_CLOUD_NAME || "",
        apiKey: process.env.CLOUDINARY_API_KEY || "",
        apiSecret: process.env.CLOUDINARY_API_SECRET || "",
      };
  return cfg.cloudName && cfg.apiKey && cfg.apiSecret ? cfg : null;
}

export const isCloudinaryConfigured = () => Boolean(cloudinaryConfig());

/** Everything the browser needs for one signed upload into the reviews folder. */
export function signReviewUpload() {
  const cfg = cloudinaryConfig();
  if (!cfg) return null;
  const params = { allowed_formats: FORMATS, folder: REVIEW_FOLDER, timestamp: Math.floor(Date.now() / 1000), transformation: INCOMING };
  const toSign = Object.keys(params)
    .sort()
    .map((k) => `${k}=${params[k]}`)
    .join("&");
  const signature = crypto.createHash("sha1").update(toSign + cfg.apiSecret).digest("hex");
  return { cloudName: cfg.cloudName, apiKey: cfg.apiKey, signature, ...params };
}

/** A public id our signed uploads could have produced. */
export const isReviewPhotoId = (id) => typeof id === "string" && new RegExp(`^${REVIEW_FOLDER}/[A-Za-z0-9_-]{6,80}$`).test(id);
