import { getMenuProducts } from "@/lib/db/products.server";
import { SITE_URL } from "@/lib/seo";
import { productPhotos } from "@/lib/content";
import { galleryImages } from "@/lib/gallery";
import { deliveryCities } from "@/lib/deliveryCities";
import { occasions } from "@/lib/occasions";

// /sitemap.xml — every public page, with its photos so they can show up in
// Google Images too.
export default async function sitemap() {
  const products = await getMenuProducts();
  const now = new Date();
  return [
    { url: SITE_URL, lastModified: now, changeFrequency: "daily", priority: 1 },
    ...products.map((p) => ({
      url: `${SITE_URL}/product/${p.slug}`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.9,
      images: (productPhotos[p.slug] || [p.image]).map((src) => `${SITE_URL}${src}`),
    })),
    { url: `${SITE_URL}/menu`, lastModified: now, changeFrequency: "weekly", priority: 0.8 },
    ...deliveryCities.map((c) => ({ url: `${SITE_URL}/delivery/${c.slug}`, lastModified: now, changeFrequency: "monthly", priority: 0.7 })),
    { url: `${SITE_URL}/tyohar`, lastModified: now, changeFrequency: "monthly", priority: 0.7 },
    ...occasions.map((o) => ({ url: `${SITE_URL}/tyohar/${o.slug}`, lastModified: now, changeFrequency: "monthly", priority: 0.7 })),
    { url: `${SITE_URL}/contact`, lastModified: now, changeFrequency: "monthly", priority: 0.7 },
    { url: `${SITE_URL}/gallery`, lastModified: now, changeFrequency: "monthly", priority: 0.6, images: galleryImages.map((g) => `${SITE_URL}${g.src}`) },
    { url: `${SITE_URL}/track-order`, changeFrequency: "yearly", priority: 0.3 },
    { url: `${SITE_URL}/terms`, changeFrequency: "yearly", priority: 0.2 },
    { url: `${SITE_URL}/privacy`, changeFrequency: "yearly", priority: 0.2 },
    { url: `${SITE_URL}/refund-shipping`, changeFrequency: "yearly", priority: 0.3 },
  ];
}
