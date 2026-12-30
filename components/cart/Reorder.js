"use client";

import { useEffect, useRef, useState } from "react";
import { useCart } from "@/context/CartContext";
import { parseReorder } from "@/lib/reorder";
import { cartKey } from "@/lib/packs";

// Reads /cart?add=… (see lib/reorder.js), puts those items in the cart once,
// then cleans the URL so a refresh doesn't add them again. Items already in
// the cart in the same pack size are left as they are.
export default function Reorder() {
  const { addItem, items, hydrated } = useCart();
  const done = useRef(false);
  const [note, setNote] = useState("");

  useEffect(() => {
    if (!hydrated || done.current) return;
    done.current = true;
    const wanted = parseReorder(new URLSearchParams(window.location.search).get("add"));
    if (!wanted.length) return;
    window.history.replaceState(null, "", "/cart");
    const have = new Set(items.map((i) => i.key));
    fetch("/api/products")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        let added = 0;
        let missing = 0;
        for (const w of wanted) {
          const p = d?.products?.find((x) => x.slug === w.slug);
          if (!p || p.deliverable === false || p.inStock === false) {
            missing++;
            continue;
          }
          if (have.has(cartKey(p.slug, w.boxes))) continue;
          addItem(p, w.qty, w.boxes);
          added++;
        }
        if (added) setNote(missing ? "Pichhle order ka baaki saamaan cart mein aa gaya. Kuch cheez abhi nahi mil rahi." : "✓ Pichhla order cart mein aa gaya. Bas checkout kariye.");
        else if (missing) setNote("Pichhle order ka peda abhi khatam hai. Kal subah phir try kariye.");
      })
      .catch(() => {});
  }, [hydrated, items, addItem]);

  if (!note) return null;
  return (
    <p role="status" className="mx-auto mt-6 max-w-4xl rounded-xl bg-leaf/10 px-4 py-3 text-sm font-semibold text-leaf-dark">
      {note}
    </p>
  );
}
