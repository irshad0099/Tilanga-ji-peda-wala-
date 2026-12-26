"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Gallery from "@/components/product/Gallery";

/** WebGL 2 is what three.js needs; without it the CSS ring is used. */
function webglOk() {
  try {
    return !!document.createElement("canvas").getContext("webgl2");
  } catch {
    return false;
  }
}

// Product photos on a turning ring, drawn in 3D with three.js
// (components/product/ringScene.js). The first photo is a normal image so the
// page shows it at once (and Google sees it). After the page has loaded,
// three.js and the photos load, the 3D ring fades in over the plain photo,
// and the side cards come out. Without WebGL the CSS ring
// (components/product/Gallery.js) is shown. Styles: globals.css, "Photo ring".
export default function Gallery3D({ images, name, savePct }) {
  const n = images.length;
  const [mode, setMode] = useState("start"); // start → live (3D) | flat (CSS ring)
  const [front, setFront] = useState(0);
  const box = useRef(null);
  const canvas = useRef(null);
  const still = useRef(null);
  const ring = useRef(null);
  const list = images.join("|"); // the effect restarts only if the photos change

  useEffect(() => {
    if (n < 2) return;
    let dead = false;
    let timer;
    const begin = () => {
      if (!webglOk()) return setMode("flat");
      import("./ringScene")
        .then(({ startRing }) => {
          if (dead) return;
          ring.current = startRing({
            canvas: canvas.current,
            box: box.current,
            measure: () => still.current?.offsetWidth,
            images,
            onReady: () => !dead && setMode("live"),
            onFront: (i) => !dead && setFront(i),
            onFail: () => {
              if (dead) return;
              ring.current?.destroy();
              ring.current = null;
              setMode("flat");
            },
          });
        })
        .catch((err) => {
          console.warn("3D photo ring off:", err);
          if (!dead) setMode("flat");
        });
    };
    if (document.readyState === "complete") timer = setTimeout(begin, 200);
    else window.addEventListener("load", begin, { once: true });
    return () => {
      dead = true;
      clearTimeout(timer);
      window.removeEventListener("load", begin);
      ring.current?.destroy();
      ring.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [list, n]);

  if (mode === "flat") return <Gallery images={images} name={name} savePct={savePct} />;

  const live = mode === "live";
  const arrow =
    "absolute top-1/2 z-[110] hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-cream/90 text-leaf-dark shadow-md transition hover:bg-white lg:flex";

  return (
    <div
      role="group"
      aria-label={`${name} photos`}
      className="ring-wrap ring-wrap-3d"
      onMouseEnter={() => ring.current?.hold(true)}
      onMouseLeave={() => ring.current?.hold(false)}
      onFocus={(e) => e.target.matches(":focus-visible") && ring.current?.hold(true)}
      onBlur={() => ring.current?.hold(false)}
    >
      <div className="relative">
        <div ref={box} className="photo-ring">
          {/* The plain first photo: shown until the 3D ring is drawn over it. */}
          <div ref={still} className={`ring-card transition-opacity duration-500 ${live ? "opacity-0" : ""}`}>
            <Image
              src={images[0]}
              alt={`${name} — Tilangaji peda, Sakaddi (photo 1)`}
              width={1000}
              height={1250}
              priority
              draggable={false}
              sizes="(min-width: 1024px) 500px, 68vw"
              className="h-full w-full object-cover"
            />
          </div>
          <canvas ref={canvas} aria-hidden="true" className={`ring-canvas transition-opacity duration-500 ${live ? "opacity-100" : "opacity-0"}`} />
          {savePct > 0 && (
            <span
              className={`ring-badge pointer-events-none absolute z-[105] rounded-xl bg-[#4F7A1C] px-3.5 py-2 text-sm font-extrabold tracking-wide text-cream shadow-lg transition-opacity duration-300 ${
                front === 0 ? "opacity-100" : "opacity-0"
              }`}
            >
              SAVE {savePct}%
            </span>
          )}
        </div>
        {n > 1 && (
          <>
            <button type="button" onClick={() => ring.current?.step(-1)} aria-label="Previous photo" className={`${arrow} left-0`}>
              <svg width="10" height="16" viewBox="0 0 10 16" aria-hidden="true"><path d="M8 2L2 8l6 6" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /></svg>
            </button>
            <button type="button" onClick={() => ring.current?.step(1)} aria-label="Next photo" className={`${arrow} right-0`}>
              <svg width="10" height="16" viewBox="0 0 10 16" aria-hidden="true"><path d="M2 2l6 6-6 6" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /></svg>
            </button>
          </>
        )}
      </div>

      {n > 1 && (
        <div className="ring-thumbs relative z-[120] mx-auto flex max-w-[460px] justify-center gap-2 sm:gap-3">
          {images.map((src, i) => (
            <button
              key={src}
              type="button"
              onClick={() => ring.current?.pick(i)}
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
      <p className="sr-only" aria-live="polite">
        Photo {front + 1} of {n}
      </p>
    </div>
  );
}
