"use client";

import Link from "next/link";
import Image from "next/image";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useCart } from "@/context/CartContext";
import { formatRupees } from "@/lib/format";
import { packLabel } from "@/lib/packs";
import { flyToCart } from "@/lib/flyToCart";
import { onlineDiscountLabel, packOffer } from "@/lib/pricing";
import DeliveryTimeline from "@/components/product/DeliveryTimeline";

// Small sideways nudges so a stack looks hand-placed, not machine-aligned.
const NUDGE = [0, 3, -2, 4, -3, 2];

/** Flat mithai boxes stacked like at the counter: one per box in the pack. */
function BoxStack({ boxes, animate }) {
  const shown = Math.min(boxes, 6);
  return (
    <span className="flex h-[86px] flex-col-reverse items-center justify-start gap-[3px]" aria-hidden="true">
      {Array.from({ length: shown }, (_, i) => (
        <span
          key={i}
          className={`mbox ${animate ? "mbox-drop" : ""}`}
          style={{ transform: `translateX(${NUDGE[i]}px)`, animationDelay: animate ? `${i * 90}ms` : undefined }}
        />
      ))}
    </span>
  );
}

function PackPicker({ product, packs, boxes, onPick }) {
  return (
    <div role="radiogroup" aria-labelledby={`packs-${product.slug}`} className="mt-3 grid grid-cols-3 gap-2.5 sm:gap-3">
      {packs.map((p) => {
        const on = p.boxes === boxes;
        return (
          <button
            key={p.boxes}
            type="button"
            role="radio"
            aria-checked={on}
            onClick={() => onPick(p.boxes)}
            className={`flex flex-col items-center rounded-2xl border-2 px-2 pb-3 pt-3 transition-colors focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-haldi ${
              on ? "border-leaf-dark bg-butter" : "border-ink/10 bg-cream hover:border-leaf/50"
            }`}
          >
            {/* Re-mount on select so the boxes drop in again. */}
            <BoxStack key={on ? "on" : "off"} boxes={p.boxes} animate={on} />
            <span className={`mt-2 text-[17px] font-black leading-none ${on ? "text-leaf-dark" : "text-ink"}`}>{packLabel(p.boxes, product.weight)}</span>
            <span className="mt-1 text-[13px] font-bold text-ink/65">{formatRupees(p.price)}</span>
          </button>
        );
      })}
    </div>
  );
}

/**
 * The menu's order counter for one deliverable product: pick how much peda,
 * see the price, add to cart or go straight to checkout.
 */
export default function MenuCounter({ product, packs, facts, retail, priority = false }) {
  const { addItem, openCart } = useCart();
  const router = useRouter();
  const [boxes, setBoxes] = useState(packs[0].boxes);
  const [added, setAdded] = useState(false);
  const pack = packs.find((p) => p.boxes === boxes) || packs[0];
  const soldOut = product.inStock === false;
  const offer = packOffer(pack.price, pack.mrp, retail);
  const cut = offer.was > offer.final;

  function add(e) {
    addItem(product, 1, boxes);
    flyToCart(e.currentTarget, product.image);
    setTimeout(openCart, 750);
    setAdded(true);
    setTimeout(() => setAdded(false), 1800);
  }

  function buy() {
    addItem(product, 1, boxes);
    router.push("/checkout");
  }

  return (
    <article className="grid gap-7 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:gap-14">
      <Link href={`/product/${product.slug}`} className="group relative block self-start overflow-hidden rounded-[28px] bg-cream-dark lg:sticky lg:top-28">
        <Image
          src={product.image}
          alt={product.name}
          width={900}
          height={1100}
          priority={priority}
          sizes="(min-width: 1024px) 560px, 100vw"
          className="aspect-[4/3] w-full object-cover object-[50%_35%] transition-transform duration-700 group-hover:scale-[1.03] lg:aspect-[4/5]"
        />
      </Link>

      <div className="lg:pt-4">
        <h1 className="leading-none">
          <span lang="hi" className="block font-story text-[44px] leading-[1.05] text-leaf-dark sm:text-[60px]">
            {product.hindiName || product.name}
          </span>
          {product.hindiName && <span className="mt-2 block text-[17px] font-extrabold text-ink/80 sm:text-xl">{product.name}</span>}
        </h1>
        <p className="mt-4 max-w-[46ch] text-[15px] leading-relaxed text-ink/75">
          Sakaddi ki dukaan par roz haath se banta hai, 1975 se. Shuddh khoya aur desi ghee, aur kuch nahi.
        </p>

        <h2 id={`packs-${product.slug}`} className="mt-8 text-[17px] font-extrabold text-ink">
          Kitna peda chahiye?
        </h2>
        <PackPicker product={product} packs={packs} boxes={boxes} onPick={setBoxes} />

        <div className="mt-6">
          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
            {cut && <s className="text-[22px] font-bold leading-none text-ink/45 decoration-2">{formatRupees(offer.was)}</s>}
            <span key={offer.final} className="animate-[fadeIn_.3s_ease] text-[40px] font-black leading-none text-leaf-dark">{formatRupees(offer.final)}</span>
            {offer.off > 0 && (
              <span className="self-center rounded-full bg-leaf px-2.5 py-1 text-[12px] font-extrabold leading-none text-cream">{offer.pct}% OFF</span>
            )}
          </div>
          {offer.off > 0 ? (
            <p className="mt-2 text-sm font-semibold text-ink/70">
              Aapko <strong className="text-leaf-dark">{formatRupees(offer.final)}</strong> mein milega ({packLabel(pack.boxes, product.weight)} peda) · har order par {onlineDiscountLabel(retail)}, saare tax ke saath
            </p>
          ) : (
            <p className="mt-2 text-sm font-semibold text-ink/60">{packLabel(pack.boxes, product.weight)} peda, saare tax ke saath</p>
          )}
        </div>

        {soldOut ? (
          <p className="mt-5 rounded-2xl bg-ink/5 px-4 py-3.5 text-[15px] font-bold text-ink/70">Aaj ka peda khatam ho gaya. Kal subah se phir order kar sakte hain.</p>
        ) : (
          <div className="mt-5 grid gap-2.5 sm:grid-cols-[1fr_1.4fr]">
            <button
              type="button"
              onClick={add}
              className="rounded-2xl border-2 border-leaf-dark bg-cream py-3.5 text-[15px] font-extrabold text-leaf-dark transition hover:bg-leaf-dark hover:text-cream focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-haldi"
            >
              {added ? "Cart mein aa gaya" : "Cart mein daaliye"}
            </button>
            <button
              type="button"
              onClick={buy}
              className="btn-3d flex items-center justify-between rounded-2xl bg-leaf-dark px-5 py-3.5 text-[15px] font-extrabold text-cream focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-haldi"
            >
              <span>Abhi order kariye</span>
              <span className="text-haldi">{formatRupees(offer.final)}</span>
            </button>
          </div>
        )}

        <ul className="mt-6 space-y-2 text-[14px] font-semibold text-ink/75">
          {facts.map((f) => (
            <li key={f} className="flex gap-2.5">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" className="mt-0.5 shrink-0 text-leaf" aria-hidden="true">
                <path d="M20 6 9 17l-5-5" />
              </svg>
              {f}
            </li>
          ))}
        </ul>

        <div className="mt-6">
          <DeliveryTimeline />
        </div>

        <Link href={`/product/${product.slug}`} className="mt-5 inline-block text-[14px] font-bold text-leaf underline decoration-leaf/40 underline-offset-4 hover:decoration-leaf">
          Peda ke baare mein poori jaankari aur reviews
        </Link>
      </div>
    </article>
  );
}
