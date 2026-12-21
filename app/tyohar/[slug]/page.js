import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getMenuProducts } from "@/lib/db/products.server";
import { getSettings } from "@/lib/db/settings.server";
import { occasions, findOccasion } from "@/lib/occasions";
import { productPhotos } from "@/lib/content";
import { packsFor } from "@/lib/packs";
import { maxOrderKg, orderTotals } from "@/lib/pricing";
import { JsonLd, breadcrumbJsonLd, faqJsonLd } from "@/lib/seo";

export function generateStaticParams() {
  return occasions.map((o) => ({ slug: o.slug }));
}

export async function generateMetadata({ params }) {
  const o = findOccasion((await params).slug);
  if (!o) return {};
  const { title, description, slug } = o;
  return {
    title: { absolute: `${title} | Tilangaji` },
    description,
    alternates: { canonical: `/tyohar/${slug}` },
    openGraph: { title, description, url: `/tyohar/${slug}`, type: "website", images: [{ url: "/opengraph-image.jpg", width: 1200, height: 630, alt: "Tilangaji Classic Khoya Peda" }] },
  };
}

const rs = (n) => `₹${n.toLocaleString("en-IN")}`;

export default async function OccasionPage({ params }) {
  const o = findOccasion((await params).slug);
  if (!o) notFound();
  const [products, { retail, whatsapp }] = await Promise.all([getMenuProducts(), getSettings()]);
  const product = products.find((p) => p.inStock !== false) || products[0];
  const others = occasions.filter((x) => x.slug !== o.slug);
  const maxKg = maxOrderKg(retail);
  const bulkRate = Number(retail.bulkPricePerKg) || 0;
  const bulkFrom = Number(retail.bulkFromKg) || 0;
  const wa = `https://wa.me/${whatsapp.number}?text=${encodeURIComponent(
    `Namaste, ${o.name} ke liye peda chahiye.\nKitna (kg): \nDate: \nPincode: `
  )}`;

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
      <JsonLd data={breadcrumbJsonLd([["Home", "/"], ["Tyohaar", "/tyohar"], [o.name, `/tyohar/${o.slug}`]])} />
      <JsonLd data={faqJsonLd(o.faqs)} />

      <div className="grid items-center gap-10 lg:grid-cols-[1.2fr_1fr]">
        <div>
          <p lang="hi" className="font-display text-2xl font-black text-mustard">{o.hindi}</p>
          <h1 className="mt-1 font-display text-4xl font-black leading-tight text-leaf-dark sm:text-5xl">{o.heading}</h1>
          <p className="mt-4 text-[17px] leading-relaxed text-ink/80">{o.intro}</p>
          <div className="mt-6 flex flex-wrap gap-3">
            {product && (
              <Link href={`/product/${product.slug}`} className="btn-3d inline-flex rounded-xl bg-leaf px-6 py-3 text-[16px] font-extrabold text-cream hover:bg-leaf-dark">
                {product.inStock === false ? "Peda dekhiye" : `Order kariye · ${rs(product.price)}`}
              </Link>
            )}
            <a href={wa} target="_blank" rel="noopener" className="inline-flex rounded-xl border-2 border-leaf px-6 py-3 text-[16px] font-extrabold text-leaf hover:bg-leaf hover:text-cream">
              Bada order WhatsApp par
            </a>
          </div>
        </div>
        {product && (
          <Image
            src={(productPhotos[product.slug] || [product.image])[0]}
            alt={`${product.name}, ${product.weight}, ${o.name} ke liye`}
            width={1122}
            height={1402}
            priority
            sizes="(min-width: 1024px) 440px, 100vw"
            className="mx-auto w-full max-w-sm rounded-3xl"
          />
        )}
      </div>

      {product && (
        <section className="mt-14">
          <h2 className="font-display text-3xl font-black text-leaf-dark">Pack aur daam</h2>
          <div className="mt-4 overflow-x-auto rounded-2xl ring-1 ring-gold/40">
            <table className="w-full bg-white/60 text-left text-[14px] sm:text-[15px]">
              <thead className="bg-leaf text-cream">
                <tr>
                  <th className="px-2.5 py-3 sm:px-4">Peda</th>
                  <th className="px-2.5 py-3 sm:px-4">Delivery</th>
                  <th className="px-2.5 py-3 sm:px-4">Kul (online payment)</th>
                </tr>
              </thead>
              <tbody>
                {packsFor(product).map((pack) => {
                  const t = orderTotals(pack.price, retail, "online");
                  return (
                    <tr key={pack.boxes} className="border-t border-gold/30">
                      <th scope="row" className="px-2.5 py-3 font-bold text-ink sm:px-4">
                        {pack.boxes} × {String(product.weight || "").replace(/\s*box$/i, "")}
                      </th>
                      <td className="px-2.5 py-3 sm:px-4">{t.deliveryFee ? rs(t.deliveryFee) : "Free"}</td>
                      <td className="px-2.5 py-3 font-bold text-leaf sm:px-4">{rs(t.total)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="mt-3 text-sm text-ink/70">
            {rs(retail.freeShippingAbove)} ya usse zyada ke order par delivery free hai. Isse bada order{" "}
            <Link href="/tyohar/bulk-order" className="font-bold text-leaf underline underline-offset-4">bulk order</Link> se kariye.
          </p>
        </section>
      )}

      {(bulkRate > 0 || maxKg > 0) && (
        <section className="mt-10 rounded-2xl bg-leaf/10 p-6 ring-1 ring-leaf/20">
          <h2 className="font-display text-2xl font-black text-leaf-dark">Bade order ka hisaab</h2>
          <ul className="mt-3 space-y-1.5 text-[16px] text-ink/85">
            {bulkRate > 0 && (
              <li>
                ✓ {bulkFrom} kg ya usse zyada par sirf <b className="text-leaf-dark">{rs(bulkRate)} per kg</b>. Ye daam cart mein apne aap lag jata hai.
              </li>
            )}
            {maxKg > 0 && <li>✓ Website se ek order mein {maxKg} kg tak mangaa sakte hain.</li>}
            {maxKg > 0 && (
              <li>
                ✓ Isse bada order?{" "}
                <a href={wa} target="_blank" rel="noopener" className="font-bold text-leaf underline underline-offset-4">WhatsApp par bataiye</a>
              </li>
            )}
          </ul>
        </section>
      )}

      <div className="mt-14 grid gap-10 md:grid-cols-2">
        {o.sections.map((s) => (
          <section key={s.title}>
            <h2 className="font-display text-2xl font-black text-leaf-dark">{s.title}</h2>
            <p className="mt-3 text-[16px] leading-relaxed text-ink/80">{s.text}</p>
          </section>
        ))}
      </div>

      <section className="mt-14">
        <h2 className="font-display text-3xl font-black text-leaf-dark">{o.name} ke sawaal</h2>
        <dl className="mt-4 divide-y divide-gold/30">
          {o.faqs.map((f) => (
            <div key={f.q} className="py-4">
              <dt className="text-[17px] font-bold text-ink">{f.q}</dt>
              <dd className="mt-1 text-[16px] text-ink/75">{f.a}</dd>
            </div>
          ))}
        </dl>
      </section>

      <nav aria-label="Aur tyohaar" className="mt-10 text-[16px] text-ink/80">
        <span className="font-bold text-ink">Aur mauke: </span>
        {others.map((x, i) => (
          <span key={x.slug}>
            {i > 0 && " · "}
            <Link href={`/tyohar/${x.slug}`} className="font-bold text-leaf underline underline-offset-4">{x.name}</Link>
          </span>
        ))}
      </nav>
    </div>
  );
}
