"use client";

import { useEffect, useState } from "react";

// "App install kariye" — the website installs like an app (it has a web app
// manifest), no Play Store needed.
//   Android / desktop Chrome & Edge: the browser offers an install prompt
//     ("beforeinstallprompt"); we keep it and open it when the button is tapped.
//   iPhone / iPad Safari: no prompt exists, so we show the Share → Add to
//     Home Screen steps instead.
//   Already installed (opened from the home-screen icon) or a browser that
//     can't install: nothing is shown.

let savedPrompt = null;
const listeners = new Set();
const notify = () => listeners.forEach((fn) => fn());

if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault(); // keep it for our button instead of Chrome's mini-bar
    savedPrompt = e;
    notify();
  });
  window.addEventListener("appinstalled", () => {
    savedPrompt = null;
    try {
      localStorage.setItem("tj_app_installed", "1");
    } catch {}
    notify();
  });
}

function detect() {
  const standalone = window.matchMedia?.("(display-mode: standalone)").matches || navigator.standalone;
  if (standalone) return "installed";
  if (savedPrompt) return "prompt";
  const ua = navigator.userAgent;
  const ios = /iphone|ipad|ipod/i.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  // Only Safari can add to the home screen on older iOS; other iOS browsers show
  // a Share button too on iOS 16.4+, so the same steps work there.
  if (ios) return "ios";
  return "none";
}

export default function InstallApp({ className = "", compact = false, pill = false }) {
  const [state, setState] = useState("none");
  const [showSteps, setShowSteps] = useState(false);

  useEffect(() => {
    // Chrome needs a service worker for the app; ours only shows order notifications.
    if ("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js").catch(() => {});
    const update = () => setState(detect());
    update();
    listeners.add(update);
    return () => listeners.delete(update);
  }, []);

  async function install() {
    if (!savedPrompt) return;
    const p = savedPrompt;
    savedPrompt = null;
    p.prompt();
    await p.userChoice.catch(() => null);
    setState(detect());
  }

  if (state === "none" || state === "installed") return null;

  // One small button (used in the footer).
  if (pill) {
    return (
      <div className={className}>
        <button
          type="button"
          onClick={state === "prompt" ? install : () => setShowSteps((v) => !v)}
          aria-expanded={state === "ios" ? showSteps : undefined}
          className="inline-flex items-center gap-2 rounded-full border border-haldi/60 bg-haldi/10 px-5 py-2.5 text-[15px] font-extrabold text-haldi transition-colors hover:bg-haldi hover:text-leaf-dark"
        >
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true">
            <path d="M12 4v11m0 0l-4-4m4 4l4-4M5 20h14" />
          </svg>
          App install kariye
        </button>
        {state === "ios" && showSteps && (
          <p className="mt-2 text-[13px] font-semibold leading-relaxed text-cream/80">
            Neeche <b>Share</b> button dabaiye, phir <b>Add to Home Screen</b> aur <b>Add</b>.
          </p>
        )}
      </div>
    );
  }

  return (
    <div className={`rounded-2xl border border-gold/50 bg-white/70 p-4 text-left shadow-sm ${className}`}>
      <div className="flex items-center gap-3">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/icons/icon-192.png?v=3" alt="" width={44} height={44} className="h-11 w-11 shrink-0 rounded-xl shadow" />
        <div className="min-w-0 flex-1">
          <p className="font-black text-leaf-dark">Tilangaji app install kariye</p>
          {!compact && <p className="text-xs font-semibold text-ink/60">Phone par ek tap mein order · free · Play Store ki zaroorat nahi</p>}
        </div>
      </div>
      {state === "prompt" ? (
        <button
          type="button"
          onClick={install}
          className="btn-3d mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-leaf px-4 py-2.5 text-sm font-extrabold text-cream hover:bg-leaf-dark"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true">
            <path d="M12 4v11m0 0l-4-4m4 4l4-4M5 20h14" />
          </svg>
          App install kariye
        </button>
      ) : showSteps ? (
        <ol className="mt-3 space-y-1 text-sm text-ink/75">
          <li>1. Neeche <b>Share</b> button (⬆️) dabaiye</li>
          <li>2. <b>Add to Home Screen</b> chuniye</li>
          <li>3. <b>Add</b> dabaiye — Tilangaji ka icon home screen par aa jaayega</li>
        </ol>
      ) : (
        <button
          type="button"
          onClick={() => setShowSteps(true)}
          className="mt-3 w-full rounded-xl border-2 border-leaf px-4 py-2 text-sm font-extrabold text-leaf hover:bg-leaf hover:text-cream"
        >
          iPhone par kaise install karein?
        </button>
      )}
    </div>
  );
}
