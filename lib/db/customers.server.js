// Customer accounts — server-only. A customer signs in with their mobile
// number and a password they choose (no OTP). Passwords are stored as scrypt
// hashes; sessions are random tokens kept in MongoDB (only a SHA-256 of the
// token is stored), so no extra secret env var is needed.

import crypto from "node:crypto";
import { promisify } from "node:util";
import { getDb } from "@/lib/mongodb";

const scrypt = promisify(crypto.scrypt);

const CUSTOMERS = "customers";
const SESSIONS = "customer_sessions";
const RESETS = "password_resets";
const RESET_MINUTES = 30;
export const SESSION_DAYS = 90;
const MAX_FAILS = 8;
const LOCK_MINUTES = 15;

export class AccountError extends Error {
  constructor(message, field) {
    super(message);
    this.field = field;
  }
}

export function normalizePhone(raw) {
  const digits = String(raw || "").replace(/\D/g, "");
  return digits.length === 12 && digits.startsWith("91") ? digits.slice(2) : digits;
}

export function validPhone(phone) {
  return /^[6-9]\d{9}$/.test(phone);
}

export function checkPassword(pw) {
  if (typeof pw !== "string" || pw.length < 6) return "Password kam se kam 6 akshar ka rakhiye.";
  if (pw.length > 100) return "Password bahut lamba hai.";
  return "";
}

async function hashPassword(pw) {
  const salt = crypto.randomBytes(16);
  const key = await scrypt(pw, salt, 64);
  return `scrypt$${salt.toString("hex")}$${key.toString("hex")}`;
}

async function verifyHash(pw, stored) {
  const [, saltHex, keyHex] = String(stored || "").split("$");
  if (!saltHex || !keyHex) return false;
  const key = await scrypt(pw, Buffer.from(saltHex, "hex"), 64);
  const want = Buffer.from(keyHex, "hex");
  return want.length === key.length && crypto.timingSafeEqual(want, key);
}

/** What the browser may see about a customer. */
export function publicCustomer(c) {
  if (!c) return null;
  return {
    id: c._id,
    name: c.name,
    phone: c.phone,
    email: c.email || "",
    address: c.address || "",
    pincode: c.pincode || "",
    // The address in parts, from the last order (older accounts have only `address`).
    addr: c.addr || null,
  };
}

async function collections() {
  const db = await getDb();
  return { customers: db.collection(CUSTOMERS), sessions: db.collection(SESSIONS) };
}

export async function findCustomerByPhone(phone) {
  const { customers } = await collections();
  return customers.findOne({ phone });
}

export async function getCustomer(id) {
  const { customers } = await collections();
  return customers.findOne({ _id: id });
}

/** New account. Throws AccountError if the number is already registered. */
export async function createCustomer({ name, phone, password, email = "", address = "", pincode = "" }) {
  const { customers } = await collections();
  const now = new Date().toISOString();
  const doc = {
    _id: `C-${crypto.randomBytes(6).toString("hex")}`,
    name: String(name || "").trim().slice(0, 80),
    phone,
    ...(email ? { email } : {}),
    ...(address ? { address, pincode } : {}),
    passwordHash: await hashPassword(password),
    createdAt: now,
    updatedAt: now,
  };
  try {
    await customers.insertOne(doc);
  } catch (err) {
    if (err?.code === 11000 && err?.keyPattern?.email) throw new AccountError("Is email se account pehle se bana hai. Login kariye.", "email");
    if (err?.code === 11000) throw new AccountError("Is number se account pehle se bana hai. Login kariye.", "phone");
    throw err;
  }
  return doc;
}

/**
 * Check a phone + password. Locks the account for a while after repeated
 * wrong passwords so nobody can guess it by trying again and again.
 */
export async function authenticate(phone, password) {
  const { customers } = await collections();
  const c = await customers.findOne({ phone });
  if (!c) throw new AccountError("Is number se koi account nahi mila. Pehle order kariye ya Sign up kariye.", "phone");
  if (c.lockedUntil && new Date(c.lockedUntil) > new Date()) {
    throw new AccountError(`Bahut baar galat password. ${LOCK_MINUTES} minute baad dobara kariye.`, "password");
  }
  if (!(await verifyHash(String(password || ""), c.passwordHash))) {
    const fails = (c.failedLogins || 0) + 1;
    await customers.updateOne(
      { _id: c._id },
      {
        $set: {
          failedLogins: fails >= MAX_FAILS ? 0 : fails,
          ...(fails >= MAX_FAILS ? { lockedUntil: new Date(Date.now() + LOCK_MINUTES * 60_000).toISOString() } : {}),
        },
      }
    );
    throw new AccountError("Password galat hai.", "password");
  }
  if (c.failedLogins || c.lockedUntil) {
    await customers.updateOne({ _id: c._id }, { $set: { failedLogins: 0 }, $unset: { lockedUntil: "" } });
  }
  return c;
}

/** Remember the last delivery address so the next checkout is pre-filled. */
export async function saveCustomerAddress(id, { name, address, pincode, addr }) {
  const { customers } = await collections();
  await customers.updateOne(
    { _id: id },
    { $set: { address, pincode, ...(addr ? { addr } : {}), ...(name ? { name } : {}), updatedAt: new Date().toISOString() } }
  );
}

const tokenHash = (token) => crypto.createHash("sha256").update(token).digest("hex");

export async function createSession(customerId) {
  const { sessions } = await collections();
  const token = crypto.randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 86_400_000);
  await sessions.insertOne({ _id: tokenHash(token), customerId, createdAt: new Date(), expiresAt });
  return { token, expiresAt };
}

export async function customerForToken(token) {
  if (!token || typeof token !== "string" || token.length > 100) return null;
  const { sessions } = await collections();
  const s = await sessions.findOne({ _id: tokenHash(token) });
  if (!s || s.expiresAt < new Date()) return null;
  return getCustomer(s.customerId);
}

export async function deleteSession(token) {
  if (!token) return;
  const { sessions } = await collections();
  await sessions.deleteOne({ _id: tokenHash(token) });
}

/** A customer's own orders, newest first (only orders linked to the account). */
export async function ordersForCustomer(customerId) {
  const db = await getDb();
  return db
    .collection("orders")
    .find({ customerId, paymentStatus: { $ne: "awaiting_payment" } })
    .sort({ createdAt: -1 })
    .limit(100)
    .toArray();
}

/** Indexes — created once, lazily; cheap no-ops afterwards. */
let indexed = false;
export async function ensureAccountIndexes() {
  if (indexed) return;
  const db = await getDb();
  await Promise.all([
    db.collection(CUSTOMERS).createIndex({ phone: 1 }, { unique: true }),
    db.collection(CUSTOMERS).createIndex({ email: 1 }, { unique: true, partialFilterExpression: { email: { $type: "string" } } }),
    db.collection(RESETS).createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
    db.collection(SESSIONS).createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
    db.collection("orders").createIndex({ customerId: 1, createdAt: -1 }),
  ]);
  indexed = true;
}

// ---- Email ------------------------------------------------------------------

export function normalizeEmail(raw) {
  return String(raw || "").trim().toLowerCase().slice(0, 120);
}

export function validEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export async function findCustomerByEmail(email) {
  const { customers } = await collections();
  return customers.findOne({ email });
}

/** Add or change a signed-in customer's email (needed for password reset). */
export async function setCustomerEmail(id, email) {
  const { customers } = await collections();
  try {
    await customers.updateOne({ _id: id }, { $set: { email, updatedAt: new Date().toISOString() } });
  } catch (err) {
    if (err?.code === 11000) throw new AccountError("Ye email kisi aur account mein laga hai.", "email");
    throw err;
  }
}

// ---- Forgot password: one-time email link -----------------------------------

/**
 * A reset token for the account with this email. Throws AccountError if no
 * account uses the email, or after 3 links in the last hour. Only a hash of
 * the token is stored; it works once, for RESET_MINUTES.
 */
export async function createPasswordReset(email) {
  const db = await getDb();
  const customer = await db.collection(CUSTOMERS).findOne({ email });
  if (!customer) throw new AccountError("Is email se koi account nahi mila. Sahi email daaliye, ya naya account banaiye.", "email");
  const resets = db.collection(RESETS);
  const recent = await resets.countDocuments({ customerId: customer._id, createdAt: { $gte: new Date(Date.now() - 3_600_000) } });
  if (recent >= 3) throw new AccountError("Is email par abhi kai link bheje ja chuke hain. Pichhla email dekhiye, ya 1 ghante baad dobara kariye.", "email");
  const token = crypto.randomBytes(32).toString("base64url");
  await resets.insertOne({
    _id: tokenHash(token),
    customerId: customer._id,
    createdAt: new Date(),
    expiresAt: new Date(Date.now() + RESET_MINUTES * 60_000),
  });
  return { token, customer, minutes: RESET_MINUTES };
}

/** Use a reset token: set the new password, sign out everywhere. Returns the customer. */
export async function resetPasswordWithToken(token, password) {
  if (!token || typeof token !== "string" || token.length > 100) throw new AccountError("Link galat hai ya purana ho gaya.", "token");
  const db = await getDb();
  const reset = await db.collection(RESETS).findOneAndDelete({ _id: tokenHash(token) });
  if (!reset || reset.expiresAt < new Date()) throw new AccountError("Link galat hai ya purana ho gaya. Naya link mangaiye.", "token");
  const passwordHash = await hashPassword(password);
  await db.collection(CUSTOMERS).updateOne(
    { _id: reset.customerId },
    { $set: { passwordHash, failedLogins: 0, updatedAt: new Date().toISOString() }, $unset: { lockedUntil: "" } }
  );
  await Promise.all([
    db.collection(SESSIONS).deleteMany({ customerId: reset.customerId }),
    db.collection(RESETS).deleteMany({ customerId: reset.customerId }),
  ]);
  return getCustomer(reset.customerId);
}
