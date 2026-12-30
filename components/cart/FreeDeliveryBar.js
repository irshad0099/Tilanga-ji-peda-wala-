import { formatRupees } from "@/lib/format";

// "₹100 aur daaliye, delivery free" — how far the cart is from free
// delivery, as a filling bar. Shown in the cart drawer and on the cart page.
export default function FreeDeliveryBar({ subtotal, retail, className = "" }) {
  const free = Number(retail?.freeShippingAbove) || 0;
  const fee = Number(retail?.flatShippingFee) || 0;
  if (free <= 0 || fee <= 0 || !(subtotal > 0)) return null;
  const left = Math.max(0, free - subtotal);
  const pct = Math.min(100, Math.round((subtotal / free) * 100));
  const done = left === 0;

  return (
    <div className={`rounded-xl px-3 py-2.5 ${done ? "bg-leaf/10" : "bg-butter/70"} ${className}`}>
      <p className="text-[13px] font-semibold text-ink/80" aria-live="polite">
        {done ? (
          <>
            🎉 <strong className="text-leaf-dark">Delivery free ho gayi!</strong> Aapke {formatRupees(fee)} bach gaye.
          </>
        ) : (
          <>
            Bas <strong className="text-leaf-dark">{formatRupees(left)}</strong> aur daaliye, delivery free ho jaayegi ({formatRupees(fee)} bachenge).
          </>
        )}
      </p>
      <div
        className="mt-2 h-2 overflow-hidden rounded-full bg-leaf/15"
        role="progressbar"
        aria-label="Free delivery tak"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={pct}
      >
        <div className="h-full rounded-full bg-gradient-to-r from-olive to-leaf transition-[width] duration-500" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}
