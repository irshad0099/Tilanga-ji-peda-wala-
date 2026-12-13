import Link from "next/link";
import ReviewPhotoStrip from "@/components/product/ReviewPhotoStrip";
import { RATING_WORDS } from "@/lib/reviewPhotos";

// Reviews from customers who bought on the website (verified, approved in
// admin). A team member's review carries a "Tilangaji team" badge and is not
// part of the rating.

// Reviews are written from "Mere orders" (only delivered orders), so the
// button sends people there; logged-out visitors land on login first.
function WriteButton({ className = "" }) {
  return (
    <Link href="/account#orders" className={`btn-3d inline-flex items-center justify-center gap-2 rounded-xl bg-leaf px-5 py-2.5 text-sm font-extrabold text-cream hover:bg-leaf-dark ${className}`}>
      ✍️ Review likhiye
    </Link>
  );
}

function Stars({ value, className = "" }) {
  const full = Math.round(value);
  return (
    <span className={`tracking-wider text-haldi drop-shadow-[0_1px_0_#b8901f] ${className}`} aria-label={`${value} out of 5`}>
      {"★".repeat(full)}
      <span className="text-ink/15 drop-shadow-none">{"★".repeat(5 - full)}</span>
    </span>
  );
}

const when = (iso) => new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" });

export default function ProductReviews({ data }) {
  if (!data?.list.length) {
    return (
      <div className="mx-auto max-w-2xl rounded-2xl border-2 border-dashed border-gold/50 bg-cream px-6 py-8 text-center">
        <p className="text-3xl">⭐</p>
        <p className="mt-2 font-display text-2xl text-leaf">Website par pehla review aapka ho sakta hai</p>
        <p className="mt-1 text-sm text-ink/65">Peda mil gaya? &quot;Mere orders&quot; mein apne delivered order par review dijiye — photo ke saath.</p>
        <WriteButton className="mt-4" />
      </div>
    );
  }

  return (
    <div className="grid gap-8 lg:grid-cols-[18rem_1fr]">
      <div className="h-fit rounded-2xl bg-cream p-6 shadow-[0_16px_30px_-22px_rgba(47,74,29,0.6)] ring-1 ring-gold/30 lg:sticky lg:top-24">
        {data.count > 0 ? (
          <>
            <p className="font-display text-5xl font-black text-leaf-dark">
              {data.avg.toFixed(1)}
              <span className="text-2xl text-ink/40"> / 5</span>
            </p>
            <Stars value={data.avg} className="mt-1 block text-2xl" />
            <p className="mt-1 text-sm font-semibold text-ink/60">
              {data.count} verified review{data.count === 1 ? "" : "s"}
            </p>
            <ul className="mt-4 space-y-1.5">
              {[5, 4, 3, 2, 1].map((n, i) => (
                <li key={n} className="flex items-center gap-2 text-xs font-semibold text-ink/60">
                  <span className="w-6">{n}★</span>
                  <span className="h-2 flex-1 overflow-hidden rounded-full bg-leaf/10">
                    <span className="block h-full rounded-full bg-haldi" style={{ width: `${(data.dist[i] / data.count) * 100}%` }} />
                  </span>
                  <span className="w-6 text-right">{data.dist[i]}</span>
                </li>
              ))}
            </ul>
          </>
        ) : (
          <>
            <p className="font-display text-2xl leading-tight text-leaf-dark">Pehla grahak review aapka ho sakta hai</p>
            <p className="mt-2 text-sm text-ink/65">Peda mil gaya? Bataiye kaisa laga, photo bhi laga sakte hain.</p>
          </>
        )}
        <WriteButton className="mt-5 w-full" />
        <p className="mt-1.5 text-center text-[11px] text-ink/50">Sirf delivered order par</p>
        {data.photos.length > 0 && (
          <>
            <p className="mt-5 text-xs font-extrabold uppercase tracking-wider text-ink/50">Customers ki photos</p>
            <ReviewPhotoStrip photos={data.photos.slice(0, 8)} size={56} className="mt-2" />
          </>
        )}
      </div>

      <ul className="space-y-4">
        {data.list.map((r) => (
          <li key={r.id} className="rounded-2xl bg-cream p-5 ring-1 ring-gold/30">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <Stars value={r.rating} className="text-lg" />
              <span className="text-sm font-bold text-leaf">{RATING_WORDS[r.rating]}</span>
            </div>
            {r.text && <p className="mt-2 whitespace-pre-line text-[15px] leading-relaxed text-ink/85">{r.text}</p>}
            {r.photos?.length > 0 && <ReviewPhotoStrip photos={r.photos.map((p) => ({ ...p, cloud: r.cloud }))} className="mt-3" />}
            <p className="mt-3 flex flex-wrap items-center gap-x-2 text-xs font-semibold text-ink/55">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-leaf text-[11px] font-black text-cream">{r.name.charAt(0)}</span>
              <span className="text-ink/80">{r.name}</span>
              {r.team ? (
                <span className="rounded-full bg-haldi/40 px-2 py-0.5 font-bold text-leaf-dark">Tilangaji team</span>
              ) : (
                <span className="text-leaf">✓ Verified Purchase</span>
              )}
              <span>· {when(r.createdAt)}</span>
            </p>
          </li>
        ))}
      </ul>
    </div>
  );
}
