"use client";

import { useCallback, useEffect, useState } from "react";
import { reviewLarge, reviewThumb } from "@/lib/reviewPhotos";

// Customer photos as small tiles; tapping one opens it full screen
// (← → / swipe-free buttons, Esc or tap outside to close).
export default function ReviewPhotoStrip({ photos, size = 88, className = "" }) {
  const [open, setOpen] = useState(-1);
  const step = useCallback((d) => setOpen((i) => (i + d + photos.length) % photos.length), [photos.length]);

  useEffect(() => {
    if (open < 0) return;
    const onKey = (e) => {
      if (e.key === "Escape") setOpen(-1);
      if (e.key === "ArrowRight") step(1);
      if (e.key === "ArrowLeft") step(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, step]);

  if (!photos?.length) return null;
  const p = photos[open];

  return (
    <>
      <div className={`flex flex-wrap gap-2 ${className}`}>
        {photos.map((ph, i) => (
          <button key={`${ph.id}-${i}`} type="button" onClick={() => setOpen(i)} className="overflow-hidden rounded-lg ring-1 ring-gold/40 transition hover:ring-2 hover:ring-leaf" aria-label="Photo badi dekhiye">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={reviewThumb(ph.cloud, ph.id, size * 2)} alt="Customer ki photo" width={size} height={size} loading="lazy" className="object-cover" style={{ width: size, height: size }} />
          </button>
        ))}
      </div>
      {p && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-[80] flex items-center justify-center bg-ink/85 p-4 backdrop-blur-sm" onClick={() => setOpen(-1)}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={reviewLarge(p.cloud, p.id)} alt="Customer ki photo" className="max-h-[82vh] max-w-full rounded-xl object-contain shadow-2xl" onClick={(e) => e.stopPropagation()} />
          {photos.length > 1 && (
            <>
              <button type="button" onClick={(e) => (e.stopPropagation(), step(-1))} aria-label="Pichhli photo" className="absolute left-3 top-1/2 h-11 w-11 -translate-y-1/2 rounded-full bg-cream/90 text-2xl font-bold text-leaf">‹</button>
              <button type="button" onClick={(e) => (e.stopPropagation(), step(1))} aria-label="Agli photo" className="absolute right-3 top-1/2 h-11 w-11 -translate-y-1/2 rounded-full bg-cream/90 text-2xl font-bold text-leaf">›</button>
            </>
          )}
          <button type="button" onClick={() => setOpen(-1)} aria-label="Band kariye" className="absolute right-4 top-4 h-10 w-10 rounded-full bg-cream/90 text-xl font-bold text-leaf">×</button>
        </div>
      )}
    </>
  );
}
