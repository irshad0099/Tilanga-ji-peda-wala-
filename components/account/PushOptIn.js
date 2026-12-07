"use client";

import { useEffect, useState } from "react";
import { firebaseConfig, firebaseVapidKey } from "@/lib/firebase.config";

// "Order ki har khabar phone par" — asks for notification permission only
// when the customer taps the button (never on page load), then registers this
// browser with Firebase and links it to their account.

async function getFcmToken() {
  const reg = await navigator.serviceWorker.register("/sw.js");
  await navigator.serviceWorker.ready;
  const [{ initializeApp, getApps }, { getMessaging, getToken, isSupported }] = await Promise.all([
    import("firebase/app"),
    import("firebase/messaging"),
  ]);
  if (!(await isSupported())) return null;
  const app = getApps()[0] || initializeApp(firebaseConfig);
  return getToken(getMessaging(app), { vapidKey: firebaseVapidKey, serviceWorkerRegistration: reg });
}

async function saveToken(token) {
  const res = await fetch("/api/push/subscribe", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ token }),
  }).catch(() => null);
  return Boolean(res?.ok);
}

function detect() {
  if (typeof window === "undefined") return "loading";
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
  const standalone = window.matchMedia?.("(display-mode: standalone)").matches || navigator.standalone;
  if (!("Notification" in window) || !("serviceWorker" in navigator)) return ios && !standalone ? "ios" : "unsupported";
  if (Notification.permission === "granted") return "on";
  if (Notification.permission === "denied") return "blocked";
  return "ask";
}

export default function PushOptIn({ className = "" }) {
  const [state, setState] = useState("loading");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const s = detect();
    setState(s);
    // Already allowed: quietly refresh the token so it never goes stale.
    if (s === "on") getFcmToken().then((t) => t && saveToken(t)).catch((e) => console.warn("Push setup failed", e?.code || e?.message));
  }, []);

  async function turnOn() {
    setBusy(true);
    try {
      const perm = await Notification.requestPermission();
      if (perm !== "granted") return setState(perm === "denied" ? "blocked" : "ask");
      const token = await getFcmToken();
      setState(token && (await saveToken(token)) ? "on" : "error");
    } catch (e) {
      console.warn("Push setup failed", e?.code || e?.message);
      setState("error");
    } finally {
      setBusy(false);
    }
  }

  if (state === "loading" || state === "unsupported") return null;

  const box = `rounded-2xl border border-gold/40 bg-cream-dark/30 p-5 text-left ${className}`;

  if (state === "on") {
    return (
      <div className={box}>
        <p className="font-semibold text-leaf">🔔 Notification chalu hai</p>
        <p className="mt-1 text-sm text-ink/65">Order pack, courier, aur delivery ki har khabar is phone/computer par aayegi.</p>
      </div>
    );
  }

  if (state === "ios") {
    return (
      <div className={box}>
        <p className="font-semibold text-leaf">🔔 iPhone par order ki khabar paaiye</p>
        <p className="mt-1 text-sm text-ink/65">
          Safari mein neeche <b>Share</b> (⬆️) dabaiye → <b>Add to Home Screen</b>. Phir Home Screen par Tilangaji icon se site kholkar yahan notification chalu kariye.
        </p>
      </div>
    );
  }

  if (state === "blocked") {
    return (
      <div className={box}>
        <p className="font-semibold text-leaf">🔕 Notification band hai</p>
        <p className="mt-1 text-sm text-ink/65">
          Browser mein address bar ke paas 🔒 icon dabaiye → <b>Notifications</b> → <b>Allow</b>, phir page refresh kariye.
        </p>
      </div>
    );
  }

  return (
    <div className={box}>
      <p className="font-semibold text-leaf">🔔 Order ki har khabar phone par paaiye</p>
      <p className="mt-1 text-sm text-ink/65">Peda pack hua, courier ko diya, aaj pahunchega, delivered — sab turant pata chalega.</p>
      {state === "error" && <p className="mt-2 text-sm text-mustard">Chalu nahi ho paaya. Thodi der baad dobara kariye.</p>}
      <button
        type="button"
        onClick={turnOn}
        disabled={busy}
        className="mt-3 rounded-lg bg-leaf px-5 py-2.5 text-sm font-bold text-cream btn-3d hover:bg-leaf-dark disabled:opacity-70"
      >
        {busy ? "Ruko…" : "Haan, notification chalu kariye"}
      </button>
    </div>
  );
}
