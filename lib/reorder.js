// "Phir se order kariye": a link that puts an old order's items back in the
// cart. The items ride in the URL (/cart?add=slug.boxes.qty,…), so it works
// from My Orders, emails or WhatsApp without a login. Prices always come
// fresh from the menu when the items are added.

export function reorderHref(items) {
  const add = (items || [])
    .filter((i) => i?.slug)
    .map((i) => `${i.slug}.${Number(i.boxes) || 1}.${Number(i.qty) || 1}`)
    .join(",");
  return add ? `/cart?add=${encodeURIComponent(add)}` : "/menu";
}

/** [{ slug, boxes, qty }] from the ?add= value; junk entries are dropped. */
export function parseReorder(value) {
  return String(value || "")
    .split(",")
    .slice(0, 10)
    .map((part) => {
      const m = /^([a-z0-9-]{1,80})\.(\d{1,2})\.(\d{1,2})$/.exec(part.trim());
      if (!m) return null;
      const boxes = Number(m[2]);
      const qty = Math.min(20, Number(m[3]));
      return boxes >= 1 && qty >= 1 ? { slug: m[1], boxes, qty } : null;
    })
    .filter(Boolean);
}
