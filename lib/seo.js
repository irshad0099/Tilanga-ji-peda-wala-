// Structured data (schema.org JSON-LD) so Google understands the shop and
// its product: name, address, hours, phone, price and stock. No ratings —
// Google ignores self-published review stars and can penalise them.

export const SITE_URL = "https://tilangaji.com";

const abs = (path) => (path?.startsWith("http") ? path : `${SITE_URL}${path || ""}`);

/** "Open daily, 7:00 AM – 9:30 PM" → "Mo-Su 07:00-21:30" (null if unclear). */
function openingHours(text) {
  const m = String(text || "").match(/(\d{1,2}):(\d{2})\s*(AM|PM).*?(\d{1,2}):(\d{2})\s*(AM|PM)/i);
  if (!m) return null;
  const t = (h, min, ap) => `${String((Number(h) % 12) + (/pm/i.test(ap) ? 12 : 0)).padStart(2, "0")}:${min}`;
  return `Mo-Su ${t(m[1], m[2], m[3])}-${t(m[4], m[5], m[6])}`;
}

export function shopJsonLd({ shop, phones }) {
  return {
    "@context": "https://schema.org",
    "@type": ["LocalBusiness", "FoodEstablishment"],
    "@id": `${SITE_URL}/#shop`,
    name: shop.legalName,
    alternateName: ["Tilangaji Peda", "Tilanga Ji Ka Peda", "Sakaddi Peda"],
    url: SITE_URL,
    logo: { "@type": "ImageObject", url: abs("/images/brand/logo-tilangaji-v2.png") },
    image: abs("/images/peda/tilangaji-khoya-peda-box-1kg.jpg"),
    description: "Sakaddi ka mashahur peda since 1975 — pure khoya and desi ghee, hand-made daily.",
    telephone: phones?.[0],
    foundingDate: "1975",
    servesCuisine: "Indian sweets",
    priceRange: "₹₹",
    address: {
      "@type": "PostalAddress",
      streetAddress: "Sakaddi Bazaar, Ara–Patna Highway",
      addressLocality: "Sakaddi, Bhojpur",
      addressRegion: "Bihar",
      postalCode: "802160",
      addressCountry: "IN",
    },
    areaServed: { "@type": "State", name: "Bihar" },
    ...(openingHours(shop.hours) ? { openingHours: openingHours(shop.hours) } : {}),
    ...(shop.googleMapsUrl ? { hasMap: shop.googleMapsUrl, sameAs: [shop.googleMapsUrl] } : {}),
  };
}

/** Site name for search results ("Tilangaji Peda" instead of the bare domain). */
export function websiteJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": `${SITE_URL}/#website`,
    name: "Tilangaji Peda",
    alternateName: ["Tilanga Ji Ka Peda", "Tilanga Ji Ka Mashahur Peda Dukan", "Sakaddi Peda", "Tilangaji"],
    url: SITE_URL,
    inLanguage: "en-IN",
    publisher: { "@id": `${SITE_URL}/#shop` },
  };
}

/** FAQPage from the same list the accordion shows (lib/faqs.js). */
export function faqJsonLd(faqs) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
  };
}

export function productJsonLd(product, { shop, retail }, images, reviews) {
  const url = `${SITE_URL}/product/${product.slug}`;
  const days = (min, max) => ({ "@type": "QuantitativeValue", minValue: min, maxValue: max, unitCode: "DAY" });
  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: `${product.name}${product.weight ? ` (${product.weight})` : ""}`,
    alternateName: product.hindiName || undefined,
    image: (images?.length ? images : [product.image]).map(abs),
    description: product.description,
    sku: product.slug,
    category: "Food > Sweets > Peda",
    brand: { "@type": "Brand", name: "Tilangaji" },
    // Verified website reviews (approved in admin) — lets Google show stars.
    ...(reviews?.count
      ? {
          aggregateRating: { "@type": "AggregateRating", ratingValue: reviews.avg, reviewCount: reviews.count, bestRating: 5, worstRating: 1 },
          review: reviews.list.filter((r) => !r.team).slice(0, 5).map((r) => ({
            "@type": "Review",
            reviewRating: { "@type": "Rating", ratingValue: r.rating, bestRating: 5 },
            author: { "@type": "Person", name: r.name },
            datePublished: r.createdAt.slice(0, 10),
            ...(r.text ? { reviewBody: r.text } : {}),
          })),
        }
      : {}),
    offers: {
      "@type": "Offer",
      url,
      price: product.price,
      priceCurrency: "INR",
      availability: product.inStock === false ? "https://schema.org/OutOfStock" : "https://schema.org/InStock",
      itemCondition: "https://schema.org/NewCondition",
      seller: { "@id": `${SITE_URL}/#shop`, "@type": "LocalBusiness", name: shop.legalName },
      areaServed: { "@type": "State", name: "Bihar" },
      ...(retail
        ? {
            // Bihar-only delivery at the shop's flat fee (free above the threshold).
            shippingDetails: {
              "@type": "OfferShippingDetails",
              shippingRate: { "@type": "MonetaryAmount", value: product.price >= retail.freeShippingAbove ? 0 : retail.flatShippingFee, currency: "INR" },
              shippingDestination: { "@type": "DefinedRegion", addressCountry: "IN", addressRegion: "BR" },
              deliveryTime: { "@type": "ShippingDeliveryTime", handlingTime: days(0, 1), transitTime: days(1, 3) },
            },
          }
        : {}),
      // Fresh food: no returns once dispatched (see /terms).
      hasMerchantReturnPolicy: {
        "@type": "MerchantReturnPolicy",
        applicableCountry: "IN",
        returnPolicyCategory: "https://schema.org/MerchantReturnNotPermitted",
      },
    },
  };
}

export function breadcrumbJsonLd(items) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map(([name, path], i) => ({ "@type": "ListItem", position: i + 1, name, item: abs(path) })),
  };
}

/** Renders JSON-LD safely ("<" escaped so the JSON can't close the tag). */
export function JsonLd({ data }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />;
}

/**
 * Trims text for a meta description: whole sentences while they fit, else
 * whole words with "…". Google shows about 155 characters.
 */
export function metaDescription(text, max = 155) {
  const s = String(text || "").replace(/\s+/g, " ").trim();
  if (s.length <= max) return s;
  let out = "";
  for (const sentence of s.match(/[^.!?]+[.!?]+/g) || []) {
    if ((out + sentence).trim().length > max) break;
    out += sentence;
  }
  if (out.trim().length >= max * 0.6) return out.trim();
  const cut = s.slice(0, max - 1);
  return cut.slice(0, cut.lastIndexOf(" ")).replace(/[,;:—-]\s*$/, "") + "…";
}
