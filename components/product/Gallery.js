"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";

const AUTO_MS = 4500; // how long each photo stays in front
const TURN_MS = 1200; // how long one turn takes

const mod = (a, n) => ((a % n) + n) % n;
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const easeOut = (t) => 1 - Math.pow(1 - t, 3);
const stillPlease = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// Product photos as cards on a slowly turning ring, with small photos
// underneath to choose from. The side cards slide out from behind the first
// one when they've loaded. The ring turns by itself until the customer picks,
// swipes or steps; after that the photo they chose stays in front.
// Photos: lib/content.js → productPhotos. Styles: globals.css → "Photo ring".
export default function Gallery({ images, name, savePct }) {
  const n = images.length;
  const [front, setFront] = useState(0);
  const [restReady, setRestReady] = useState(false);
  const [opened, setOpened] = useState(false);
  const [auto, setAuto] = useState(true);
  const [held, setHeld] = useState(false); // mouse over it, or keyboard focus in it
  const ring = useRef(null);
  // `pos` is which photo is in front (2.5 = halfway between the 3rd and 4th),
  // `goal` where it's going, `open` how far the side cards are out (0 to 1).
  const state = useRef({ pos: 0, goal: 0, open: 0, loaded: 0, raf: 0, drag: null });

  const place = useCallback(() => {
    const el = ring.current;
    if (!el) return;
    const { pos, open } = state.current;
    const w = el.firstElementChild.offsetWidth;
    [...el.children].forEach((card, i) => {
      let d = mod(i - pos, n);
      if (d > n / 2) d -= n;
      const a = (d / n) * Math.PI * 2;
      const back = (1 - Math.cos(a)) / 2; // 0 in front, 1 at the far side
      // Wide enough that two cards never cut through each other as they swap.
      card.style.transform = `translate3d(${(Math.sin(a) * w * 0.92 * open).toFixed(2)}px, ${(-back * 40 * open).toFixed(2)}px, ${(-back * w * 1.24 * open).toFixed(2)}px) rotateY(${(Math.sin(a) * 52 * open).toFixed(2)}deg)`;
      card.style.zIndex = 100 - Math.round(back * 99);
      card.style.opacity = open > 0 || d === 0 ? 1 : 0;
      card.lastElementChild.style.opacity = Math.min(0.78, back * 1.15).toFixed(3);
    });
  }, [n]);

  /** Glide to position `goal` (and bring the side cards out, if they aren't yet). */
  const turnTo = useCallback(
    (goal, curve = ease) => {
      const s = state.current;
      cancelAnimationFrame(s.raf);
      s.goal = goal;
      setFront(mod(goal, n));
      const from = s.pos;
      const open = s.open;
      const ms = stillPlease() ? 0 : TURN_MS;
      let start = 0;
      const frame = (now) => {
        start ||= now;
        const t = ms ? Math.min(1, (now - start) / ms) : 1;
        s.pos = from + (goal - from) * curve(t);
        s.open = open + (1 - open) * easeOut(t);
        place();
        if (t < 1) s.raf = requestAnimationFrame(frame);
        else setOpened(true);
      };
      s.raf = requestAnimationFrame(frame);
    },
    [n, place]
  );

  // The other photos load once the page itself has finished loading.
  useEffect(() => {
    const s = state.current;
    const go = () => setRestReady(true);
    let timer;
    if (document.readyState === "complete") timer = setTimeout(go, 300);
    else window.addEventListener("load", go, { once: true });
    window.addEventListener("resize", place);
    return () => {
      clearTimeout(timer);
      cancelAnimationFrame(s.raf);
      window.removeEventListener("load", go);
      window.removeEventListener("resize", place);
    };
  }, [place]);

  useEffect(() => {
    if (!auto || held || !opened || n < 2 || stillPlease()) return;
    const t = setInterval(() => {
      if (!document.hidden) turnTo(state.current.goal + 1);
    }, AUTO_MS);
    return () => clearInterval(t);
  }, [auto, held, opened, n, turnTo]);

  /** A side photo has loaded (or failed): when all have, bring the cards out. */
  function sideDone() {
    if (++state.current.loaded === n - 1 && !state.current.open) turnTo(state.current.goal);
  }

  function step(dir) {
    setAuto(false);
    setRestReady(true);
    turnTo(state.current.goal + dir);
  }
  /** Bring photo i to the front the short way round. */
  function pick(i) {
    let d = mod(i - state.current.goal, n);
    if (d > n / 2) d -= n;
    step(d);
  }

  // Dragging with a finger or the mouse.
  function onDown(e) {
    const s = state.current;
    if (!opened || n < 2 || (e.pointerType === "mouse" && e.button !== 0)) return;
    s.drag = { id: e.pointerId, x: e.clientX, from: s.pos, on: false };
  }
  function onMove(e) {
    const s = state.current;
    if (!s.drag || s.drag.id !== e.pointerId) return;
    const dx = e.clientX - s.drag.x;
    if (!s.drag.on) {
      if (Math.abs(dx) < 8) return;
      s.drag.on = true;
      cancelAnimationFrame(s.raf);
      setAuto(false);
      ring.current.setPointerCapture(e.pointerId);
    }
    s.pos = s.drag.from - dx / (ring.current.firstElementChild.offsetWidth * 0.9);
    place();
  }
  function onUp(e) {
    const s = state.current;
    const drag = s.drag;
    if (!drag || drag.id !== e.pointerId) return;
    s.drag = null;
    if (!drag.on) return; // a click: the card's own onClick handles it
    const moved = s.pos - drag.from;
    // A short swipe is enough to go one photo on.
    const by = Math.abs(moved) > 0.12 && Math.abs(moved) < 1 ? Math.sign(moved) : Math.round(moved);
    turnTo(Math.round(drag.from) + by, easeOut);
  }

  const arrow =
    "absolute top-1/2 z-[110] hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-cream/90 text-leaf-dark shadow-md transition hover:bg-white lg:flex";

  return (
    <div
      role="group"
      aria-label={`${name} photos`}
      className="ring-wrap"
      onMouseEnter={() => setHeld(true)}
      onMouseLeave={() => setHeld(false)}
      onFocus={(e) => e.target.matches(":focus-visible") && setHeld(true)}
      onBlur={() => setHeld(false)}
    >
      <div className="relative">
        <div ref={ring} className="photo-ring" onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}>
          {images.map((src, i) => (
            <div key={src} className="ring-card" style={{ opacity: i ? 0 : 1 }} onClick={() => i !== front && pick(i)}>
              {(i === 0 || restReady) && (
                <Image
                  src={src}
                  alt={i === front ? `${name} — Tilangaji peda, Sakaddi (photo ${i + 1})` : ""}
                  aria-hidden={i !== front || undefined}
                  width={1000}
                  height={1250}
                  priority={i === 0}
                  loading={i === 0 ? undefined : "eager"}
                  draggable={false}
                  sizes="(min-width: 1024px) 500px, 68vw"
                  className="h-full w-full object-cover"
                  onLoad={i ? sideDone : undefined}
                  onError={i ? sideDone : undefined}
                />
              )}
              {i === 0 && savePct > 0 && (
                <span className="absolute bottom-4 left-4 rounded-xl bg-[#4F7A1C] px-3.5 py-2 text-sm font-extrabold tracking-wide text-cream shadow-lg">SAVE {savePct}%</span>
              )}
              {/* Darkens the card as it goes to the back (must stay last). */}
              <span aria-hidden="true" className="ring-fog" />
            </div>
          ))}
        </div>
        {n > 1 && (
          <>
            <button type="button" onClick={() => step(-1)} aria-label="Previous photo" className={`${arrow} left-0`}>
              <svg width="10" height="16" viewBox="0 0 10 16" aria-hidden="true"><path d="M8 2L2 8l6 6" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /></svg>
            </button>
            <button type="button" onClick={() => step(1)} aria-label="Next photo" className={`${arrow} right-0`}>
              <svg width="10" height="16" viewBox="0 0 10 16" aria-hidden="true"><path d="M2 2l6 6-6 6" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /></svg>
            </button>
          </>
        )}
      </div>

      {n > 1 && (
        <div className="relative mx-auto mt-5 flex max-w-[460px] justify-center gap-2 sm:gap-3">
          {images.map((src, i) => (
            <button
              key={src}
              type="button"
              onClick={() => pick(i)}
              aria-label={`Show photo ${i + 1}`}
              aria-current={i === front}
              className={`min-w-0 max-w-[64px] flex-1 overflow-hidden rounded-lg ring-2 ring-offset-2 ring-offset-leaf-dark transition duration-300 ${
                i === front ? "opacity-100 ring-haldi" : "opacity-65 ring-transparent hover:opacity-100"
              }`}
            >
              <Image src={src} alt="" width={128} height={160} className="aspect-[4/5] w-full object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
