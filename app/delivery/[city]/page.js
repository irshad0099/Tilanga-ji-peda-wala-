import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getMenuProducts } from "@/lib/db/products.server";
import { getSettings } from "@/lib/db/settings.server";
import { deliveryCities, findDeliveryCity } from "@/lib/deliveryCities";
import { productPhotos } from "@/lib/content";
import { packsFor } from "@/lib/packs";
import { orderTotals } from "@/lib/pricing";
import { JsonLd, breadcrumbJsonLd, faqJsonLd } from "@/lib/seo";

export async function generateMetadata({ params }) {
  const city = findDeliveryCity((await params).city);
  if (!city) return {};
  const { title, description, slug } = city;
  return {
    title: { absolute: `${title} | Tilangaji` },
    description,
    alternates: { canonical: `/delivery/${slug}` },
    openGraph: { title, description, url: `/delivery/${slug}`, type: "website", images: [{ url: "/opengraph-image.jpg", width: 1200, height: 630, alt: "Tilangaji Classic Khoya Peda" }] },
  };
}

const rs = (n) => `₹${n.toLocaleString("en-IN")}`;

export default async function DeliveryCityPage({ params }) {
  const city = findDeliveryCity((await params).city);
  if (!city) notFound();
  const [products, { retail }] = await Promise.all([getMenuProducts(), getSettings()]);
  const product = products.find((p) => p.inStock !== false) || products[0];
  const others = deliveryCities.filter((c) => c.slug !== city.slug);

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
      <JsonLd data={breadcrumbJsonLd([["Home", "/"], [`${city.name} delivery`, `/delivery/${city.slug}`]])} />
      <JsonLd data={faqJsonLd(city.faqs)} />

      <div className="grid items-center gap-10 lg:grid-cols-[1.2fr_1fr]">
        <div>
          <h1 className="font-display text-4xl font-black leading-tight text-leaf-dark sm:text-5xl">{city.heading}</h1>
          <p className="mt-4 text-[17px] leading-relaxed text-ink/80">{city.intro}</p>
          {product && (
            <Link href={`/product/${product.slug}`} className="btn-3d mt-6 inline-flex rounded-xl bg-leaf px-6 py-3 text-[16px] font-extrabold text-cream hover:bg-leaf-dark">
              {product.inStock === false ? "Peda dekhiye" : `Order kariye · ${rs(product.price)}`}
            </Link>
          )}
        </div>
        {product && (
          <Image
            src={(productPhotos[product.slug] || [product.image])[0]}
            alt={`${product.name}, ${product.weight}, ${city.name} delivery`}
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
          <h2 className="font-display text-3xl font-black text-leaf-dark">{city.name} mein kitna kharch aayega</h2>
          <div className="mt-4 overflow-x-auto rounded-2xl ring-1 ring-gold/40">
            <table className="w-full bg-white/60 text-left text-[14px] sm:text-[15px]">
              <thead className="bg-leaf text-cream">
                <tr>
                  <th className="px-2.5 py-3 sm:px-4">Peda</th>
                  <th className="px-2.5 py-3 sm:px-4">Delivery</th>
                  <th className="px-2.5 py-3 sm:px-4">Cash on delivery</th>
                  <th className="px-2.5 py-3 sm:px-4">Online payment</th>
                </tr>
              </thead>
              <tbody>
                {packsFor(product).map((pack) => {
                  const cod = orderTotals(pack.price, retail, "cod");
                  const online = orderTotals(pack.price, retail, "online");
                  return (
                    <tr key={pack.boxes} className="border-t border-gold/30">
                      <th scope="row" className="px-2.5 py-3 sm:px-4 font-bold text-ink">
                        {pack.boxes} × {String(product.weight || "").replace(/\s*box$/i, "")}
                      </th>
                      <td className="px-2.5 py-3 sm:px-4">{cod.deliveryFee ? rs(cod.deliveryFee) : "Free"}</td>
                      <td className="px-2.5 py-3 sm:px-4">{rs(cod.total)}</td>
                      <td className="px-2.5 py-3 sm:px-4 font-bold text-leaf">{rs(online.total)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="mt-3 text-sm text-ink/70">{rs(retail.freeShippingAbove)} ya usse zyada ke order par delivery free hai.</p>
        </section>
      )}

      <div className="mt-14 grid gap-10 md:grid-cols-2">
        {city.sections.map((s) => (
          <section key={s.title}>
            <h2 className="font-display text-2xl font-black text-leaf-dark">{s.title}</h2>
            <p className="mt-3 text-[16px] leading-relaxed text-ink/80">{s.text}</p>
          </section>
        ))}
      </div>

      <section className="mt-14">
        <h2 className="font-display text-3xl font-black text-leaf-dark">{city.name} ke sawaal</h2>
        <dl className="mt-4 divide-y divide-gold/30">
          {city.faqs.map((f) => (
            <div key={f.q} className="py-4">
              <dt className="text-[17px] font-bold text-ink">{f.q}</dt>
              <dd className="mt-1 text-[16px] text-ink/75">{f.a}</dd>
            </div>
          ))}
        </dl>
      </section>

      <p className="mt-10 text-[16px] text-ink/80">
        <Link href="/contact" className="font-bold text-leaf underline underline-offset-4">Dukan ka raasta dekhiye</Link>
        {others.map((c) => (
          <span key={c.slug}>
            {" · "}
            <Link href={`/delivery/${c.slug}`} className="font-bold text-leaf underline underline-offset-4">{c.name} mein delivery</Link>
          </span>
        ))}
      </p>
    </div>
  );
}
