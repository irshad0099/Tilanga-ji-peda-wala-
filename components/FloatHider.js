"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";

// Keeps the round WhatsApp button out of the way: it slides off while the
// visitor scrolls down (they are reading or reaching for a button under it),
// comes back when they scroll up, and stays off over the footer, which has
// its own WhatsApp links.
export default function FloatHider({ children }) {
  const [hidden, setHidden] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    let last = window.scrollY;
    let raf = 0;
    const check = () => {
      raf = 0;
      const y = window.scrollY;
      const footer = document.querySelector("footer");
      const nearFooter = footer && footer.getBoundingClientRect().top < window.innerHeight - 40;
      if (nearFooter) setHidden(true);
      else if (y > last + 6) setHidden(y > 120);
      else if (y < last - 6) setHidden(false);
      last = y;
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(check);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    // Short pages show the footer without any scrolling; check again on
    // every page change, as this button stays mounted across pages.
    const first = requestAnimationFrame(() => {
      setHidden(false);
      check();
    });
    return () => {
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(first);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [pathname]);

  return (
    <div
      data-hidden={hidden || undefined}
      className="fixed bottom-24 right-3 z-40 transition-[transform,opacity] duration-300 ease-out data-[hidden]:pointer-events-none data-[hidden]:translate-x-24 data-[hidden]:opacity-0 motion-reduce:transition-none sm:bottom-6 sm:right-4"
    >
      {children}
    </div>
  );
}
