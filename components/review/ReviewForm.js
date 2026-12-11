"use client";

import { useState } from "react";
import { RATING_WORDS } from "@/lib/reviewPhotos";

const MAX_PHOTOS = 3;

// Phone photos are often 4–8 MB. Shrink to ≤1600 px JPEG in the browser first
// so the upload is quick on mobile data. Formats the browser can't draw (e.g.
// HEIC on Android) go up as they are; Cloudinary converts them.
async function shrink(file) {
  try {
    const bmp = await createImageBitmap(file);
    const scale = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bmp.width * scale);
    canvas.height = Math.round(bmp.height * scale);
    canvas.getContext("2d").drawImage(bmp, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise((r) => canvas.toBlob(r, "image/jpeg", 0.82));
    return blob || file;
  } catch {
    return file;
  }
}

async function uploadPhoto(file, orderId) {
  const signRes = await fetch("/api/reviews/sign", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ orderId }),
  });
  const s = await signRes.json().catch(() => ({}));
  if (!signRes.ok) throw new Error(s.error || "Upload shuru nahi hua.");
  const fd = new FormData();
  fd.append("file", await shrink(file));
  for (const k of ["api_key", "timestamp", "signature", "folder", "transformation", "allowed_formats"]) {
    fd.append(k, { api_key: s.apiKey, timestamp: s.timestamp, signature: s.signature, folder: s.folder, transformation: s.transformation, allowed_formats: s.allowed_formats }[k]);
  }
  const up = await fetch(`https://api.cloudinary.com/v1_1/${s.cloudName}/image/upload`, { method: "POST", body: fd });
  const d = await up.json().catch(() => ({}));
  if (!up.ok || !d.public_id) throw new Error(d.error?.message?.includes("format") ? "Sirf photo (JPG/PNG) daaliye." : "Photo upload nahi hui.");
  return { id: d.public_id, w: d.width, h: d.height, preview: d.secure_url };
}

export default function ReviewForm({ orderId, slug, productName, photosEnabled }) {
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [text, setText] = useState("");
  const [photos, setPhotos] = useState([]); // { key, status: "uploading"|"done"|"error", preview, id, w, h, error }
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  async function addPhotos(e) {
    const files = [...(e.target.files || [])].filter((f) => f.type.startsWith("image/") || /\.(heic|heif)$/i.test(f.name));
    e.target.value = "";
    const room = MAX_PHOTOS - photos.length;
    for (const file of files.slice(0, room)) {
      const key = `${Date.now()}-${Math.random()}`;
      const local = URL.createObjectURL(file);
      setPhotos((p) => [...p, { key, status: "uploading", preview: local }]);
      uploadPhoto(file, orderId)
        .then((r) => setPhotos((p) => p.map((x) => (x.key === key ? { ...x, ...r, preview: local, status: "done" } : x))))
        .catch((err) => setPhotos((p) => p.map((x) => (x.key === key ? { ...x, status: "error", error: err.message } : x))));
    }
  }

  async function submit(e) {
    e.preventDefault();
    setError("");
    if (!rating) return setError("Pehle star chuniye ⭐");
    if (photos.some((p) => p.status === "uploading")) return setError("Photo upload ho rahi hai, thoda rukiye…");
    setBusy(true);
    const res = await fetch("/api/reviews", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        orderId,
        slug,
        rating,
        text,
        photos: photos.filter((p) => p.status === "done").map(({ id, w, h }) => ({ id, w, h })),
      }),
    }).catch(() => null);
    const data = await res?.json().catch(() => ({}));
    setBusy(false);
    if (res?.ok) setDone(true);
    else setError(data?.error || "Review save nahi hua. Dobara kariye.");
  }

  if (done) {
    return (
      <div className="rounded-xl bg-leaf/10 px-4 py-5 text-center">
        <p className="text-3xl">🙏</p>
        <p className="mt-1 font-display text-xl text-leaf">Dhanyavaad! Review mil gaya.</p>
        <p className="mt-1 text-sm text-ink/65">Dukaan check karke jaldi website par dikhayegi.</p>
      </div>
    );
  }

  const shown = hover || rating;
  return (
    <form onSubmit={submit} className="space-y-4">
      <div>
        <p className="text-sm font-semibold text-ink/75">{productName} kaisa laga?</p>
        <div className="mt-1 flex items-center gap-1" onMouseLeave={() => setHover(0)}>
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => setRating(n)}
              onMouseEnter={() => setHover(n)}
              aria-label={`${n} star`}
              aria-pressed={rating === n}
              className={`text-4xl leading-none transition-transform hover:scale-110 ${n <= shown ? "text-haldi drop-shadow-[0_1px_0_#b8901f]" : "text-ink/15"}`}
            >
              ★
            </button>
          ))}
          {shown > 0 && <span className="ml-2 text-sm font-bold text-leaf">{RATING_WORDS[shown]}</span>}
        </div>
      </div>

      <label className="block">
        <span className="text-sm font-semibold text-ink/75">Apne shabdon mein bataiye (zaroori nahi)</span>
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value.slice(0, 1000))}
          rows={4}
          placeholder="Swaad, taazgi, packing, delivery — jo bhi achha ya bura laga…"
          className="mt-1.5 w-full rounded-md border border-leaf/25 bg-cream px-4 py-3 text-[15px] outline-none focus:border-leaf"
        />
        <span className="block text-right text-xs text-ink/40">{text.length}/1000</span>
      </label>

      {photosEnabled && (
        <div>
          <p className="text-sm font-semibold text-ink/75">Photo lagaiye (3 tak, zaroori nahi)</p>
          <div className="mt-2 flex flex-wrap gap-3">
            {photos.map((p) => (
              <div key={p.key} className="relative h-24 w-24 overflow-hidden rounded-lg border border-gold/50 bg-cream-dark">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p.preview} alt="" className={`h-full w-full object-cover ${p.status === "uploading" ? "opacity-50" : ""}`} />
                {p.status === "uploading" && <span className="absolute inset-0 flex items-center justify-center text-xs font-bold text-leaf">Upload…</span>}
                {p.status === "error" && (
                  <span className="absolute inset-x-0 bottom-0 bg-[#C23B5A] px-1 py-0.5 text-center text-[10px] font-bold text-white">{p.error}</span>
                )}
                {p.status !== "uploading" && (
                  <button
                    type="button"
                    onClick={() => setPhotos((all) => all.filter((x) => x.key !== p.key))}
                    aria-label="Photo hatayein"
                    className="absolute right-1 top-1 flex h-6 w-6 items-center justify-center rounded-full bg-ink/70 text-sm text-white"
                  >
                    ×
                  </button>
                )}
              </div>
            ))}
            {photos.length < MAX_PHOTOS && (
              <label className="flex h-24 w-24 cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed border-leaf/40 text-leaf hover:bg-leaf/5">
                <span className="text-2xl">📷</span>
                <span className="text-xs font-bold">Photo</span>
                <input type="file" accept="image/*" multiple onChange={addPhotos} className="sr-only" />
              </label>
            )}
          </div>
        </div>
      )}

      {error && <p className="rounded-md bg-mustard/10 px-3 py-2 text-sm font-semibold text-mustard">{error}</p>}
      <button type="submit" disabled={busy} className="btn-3d w-full rounded-lg bg-leaf px-5 py-3 text-[15px] font-bold text-cream hover:bg-leaf-dark disabled:opacity-70">
        {busy ? "Bhej rahe hain…" : "Review bhejiye"}
      </button>
    </form>
  );
}
