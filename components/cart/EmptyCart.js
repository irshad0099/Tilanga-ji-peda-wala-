"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useCart } from "@/context/CartContext";
import { formatRupees } from "@/lib/format";
import { packLabel } from "@/lib/packs";
import { packOffer } from "@/lib/pricing";

// Empty cart: instead of only a link away, put the peda right here with a
// one-tap "add 1 kg" button. Adding it turns this page into the full cart.
export default function EmptyCart({ retail }) {
  const { addItem } = useCart();
  const [product, setProduct] = useState(null);

  useEffect(() => {
    let alive = true;
    fetch("/api/products")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        const p = d?.products?.find((x) => x.deliverable !== false && x.inStock !== false);
        if (alive && p) setProduct(p);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  const offer = product ? packOffer(product.price, product.mrp, retail) : null;

  return (
    <div className="mx-auto max-w-md px-4 py-14 text-center sm:px-6 sm:py-20">
      <h1 className="font-display text-3xl text-leaf">Aapka cart khaali hai</h1>
      <p className="mt-3 text-[15px] text-ink/70">Sakaddi ka peda ek tap mein cart mein daaliye.</p>

      {product ? (
        <div className="mt-8 flex items-center gap-4 rounded-2xl border border-gold/40 bg-cream-dark/30 p-3 text-left shadow-[0_10px_24px_-16px_rgba(40,61,16,0.6)]">
          <Link href={`/product/${product.slug}`} className="shrink-0">
            <Image src={product.image} alt={product.name} width={192} height={192} className="h-24 w-24 rounded-xl object-cover" />
          </Link>
          <div className="min-w-0 flex-1">
            {product.hindiName && (
              <p lang="hi" className="font-story text-[22px] leading-tight text-leaf-dark">
                {product.hindiName}
              </p>
            )}
            <p className="text-[13px] font-bold text-ink/70">
              {product.name} · {packLabel(1, product.weight)}
            </p>
            <p className="mt-1 flex items-baseline gap-2">
              {offer.was > offer.final && <s className="text-[13px] font-semibold text-ink/45">{formatRupees(offer.was)}</s>}
              <span className="text-[19px] font-black text-leaf-dark">{formatRupees(offer.final)}</span>
            </p>
            <button
              type="button"
              onClick={() => addItem(product, 1, 1)}
              className="mt-2 w-full rounded-xl bg-leaf-dark py-2.5 text-[14px] font-extrabold text-cream transition hover:bg-leaf focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-haldi"
            >
              Cart mein daaliye
            </button>
          </div>
        </div>
      ) : (
        <div className="mt-8 h-[122px] animate-pulse rounded-2xl bg-cream-dark/40" aria-hidden="true" />
      )}

      <Link href="/menu" className="mt-6 inline-block text-[15px] font-bold text-leaf underline decoration-haldi decoration-2 underline-offset-4">
        Poora menu dekhiye
      </Link>
    </div>
  );
}
