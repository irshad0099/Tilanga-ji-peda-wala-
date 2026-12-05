// The signed-in customer, read from the httpOnly session cookie. Server-only.

import { cookies } from "next/headers";
import { isDbConfigured } from "@/lib/mongodb";
import { createSession, customerForToken, deleteSession, ensureAccountIndexes } from "@/lib/db/customers.server";

export const SESSION_COOKIE = "tj_session";

export async function getCurrentCustomer() {
  if (!isDbConfigured()) return null;
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  try {
    return await customerForToken(token);
  } catch {
    return null;
  }
}

export async function startSession(customerId) {
  await ensureAccountIndexes();
  const { token, expiresAt } = await createSession(customerId);
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: expiresAt,
  });
}

export async function endSession() {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (token) await deleteSession(token).catch(() => {});
  store.delete(SESSION_COOKIE);
}
