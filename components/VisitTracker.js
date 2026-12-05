"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

const id = () => (crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`);

function stored(storage, key) {
  try {
    let v = storage.getItem(key);
    const fresh = !v;
    if (fresh) {
      v = id();
      storage.setItem(key, v);
    }
    return [v, fresh];
  } catch {
    return [id(), true];
  }
}

// Counts page views for the admin's Visitors page. A random visitor id lives
// in localStorage (repeat visitors), a session id in sessionStorage (one per
// visit). No cookies, no third parties.
export default function VisitTracker() {
  const pathname = usePathname();
  useEffect(() => {
    if (!pathname || navigator.webdriver) return;
    const [vid] = stored(localStorage, "tj_vid");
    const [sid, newSession] = stored(sessionStorage, "tj_sid");
    const utm = new URLSearchParams(location.search).get("utm_source") || "";
    const body = JSON.stringify({
      path: pathname,
      vid,
      sid,
      newSession,
      ref: newSession ? document.referrer : "",
      utm: newSession ? utm : "",
      screen: `${screen.width}x${screen.height}`,
    });
    if (!navigator.sendBeacon?.("/api/track", body)) {
      fetch("/api/track", { method: "POST", body, keepalive: true }).catch(() => {});
    }
  }, [pathname]);
  return null;
}
