import Link from "next/link";
import { occasions } from "@/lib/occasions";
import { JsonLd, breadcrumbJsonLd } from "@/lib/seo";

const title = "Tyohaar aur Shaadi ke liye Peda: Diwali, Chhath, Holi, Rakhi";
const description =
  "Diwali, Chhath, Holi, Rakhi, shaadi aur bulk order ke liye Sakaddi ka Tilanga Ji khoya peda. Kab order karein, kitna lagega aur Bihar mein delivery.";

export const metadata = {
  title: { absolute: `${title} | Tilangaji` },
  description,
  alternates: { canonical: "/tyohar" },
  openGraph: { title, description, url: "/tyohar", type: "website", images: [{ url: "/opengraph-image.jpg", width: 1200, height: 630, alt: "Tilangaji Classic Khoya Peda" }] },
};

export default function OccasionsIndex() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
      <JsonLd data={breadcrumbJsonLd([["Home", "/"], ["Tyohaar", "/tyohar"]])} />
      <p lang="hi" className="font-display text-2xl font-black text-mustard">त्योहार और शुभ मौके</p>
      <h1 className="mt-1 font-display text-4xl font-black leading-tight text-leaf-dark sm:text-5xl">Har mauke ka peda</h1>
      <p className="mt-4 max-w-2xl text-[17px] leading-relaxed text-ink/80">
        Tyohaar se pehle courier mein bheed hoti hai aur peda 4-5 din tak hi taaza rehta hai. Har mauke ke liye kab order karna hai aur kitna lena hai, yahan dekhiye.
      </p>
      <ul className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {occasions.map((o) => (
          <li key={o.slug}>
            <Link href={`/tyohar/${o.slug}`} className="block h-full rounded-2xl bg-white/60 p-6 ring-1 ring-gold/40 hover:ring-leaf">
              <span lang="hi" className="block font-display text-xl font-black text-mustard">{o.hindi}</span>
              <span className="mt-1 block font-display text-2xl font-black text-leaf-dark">{o.heading}</span>
              <span className="mt-2 block text-[15px] text-ink/70">{o.description}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
