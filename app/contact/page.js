import Link from "next/link";
import VisitBar from "@/components/brand/VisitBar";
import { getSettings } from "@/lib/db/settings.server";
import { deliveryCities } from "@/lib/deliveryCities";
import { JsonLd, shopJsonLd, breadcrumbJsonLd } from "@/lib/seo";

export const metadata = {
  title: "Contact aur Dukan ka Raasta",
  description: "Tilanga Ji ka peda dukan Sakaddi Bazaar mein, Ara–Patna highway par hai. Map, raasta, timing, phone aur WhatsApp number yahan dekhiye.",
  alternates: { canonical: "/contact" },
};

function Row({ label, children }) {
  return (
    <div className="border-b border-gold/30 py-4 last:border-0">
      <dt className="text-xs font-extrabold uppercase tracking-wider text-mustard">{label}</dt>
      <dd className="mt-1 text-[16px] font-semibold text-ink">{children}</dd>
    </div>
  );
}

export default async function ContactPage() {
  const settings = await getSettings();
  const { shop, phones, whatsapp } = settings;
  const cid = shop.googleMapsUrl?.match(/cid=(\d+)/)?.[1];

  return (
    <div className="overflow-x-clip">
      <JsonLd data={shopJsonLd(settings)} />
      <JsonLd data={breadcrumbJsonLd([["Home", "/"], ["Contact", "/contact"]])} />

      <div className="mx-auto max-w-6xl px-4 pt-12 sm:px-6">
        <div className="text-center">
          <h1 className="font-display text-4xl font-black text-leaf-dark sm:text-5xl">Tilanga Ji peda dukan ka raasta</h1>
          <p className="mx-auto mt-3 max-w-xl text-[16px] text-ink/75">
            Dukan Sakaddi Bazaar mein hai, Ara–Patna highway par, Maa Manokamana Mandir ke paas. Ara aur Patna, dono taraf se isi highway se aa sakte hain.
          </p>
        </div>

        <div className="mt-10 grid gap-8 lg:grid-cols-[1fr_1.3fr]">
          <dl className="rounded-3xl bg-white/60 px-6 py-3 ring-1 ring-gold/40">
            <Row label="Pata">
              {shop.legalName}
              <br />
              {shop.address}
            </Row>
            <Row label="Timing">{shop.hours}</Row>
            <Row label="Phone">
              {phones.map((p) => (
                <a key={p} href={`tel:${p.replace(/[^\d+]/g, "")}`} className="block text-leaf underline underline-offset-4">
                  {p}
                </a>
              ))}
            </Row>
            <Row label="WhatsApp">
              <a href={`https://wa.me/${whatsapp.number}`} target="_blank" rel="noreferrer" className="text-leaf underline underline-offset-4">
                Dukan ko message kariye
              </a>
              <span className="mt-1 block text-sm font-normal text-ink/70">Bade order, shaadi ya puja ke liye date aur dabbon ki ginti likh dijiye.</span>
            </Row>
            <Row label="Order ki jaankari">
              <Link href="/track-order" className="text-leaf underline underline-offset-4">
                Apna order track kariye
              </Link>
            </Row>
          </dl>

          {cid && (
            <iframe
              title="Google Maps par Tilanga Ji peda dukan, Sakaddi"
              src={`https://www.google.com/maps?cid=${cid}&output=embed`}
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              className="h-80 w-full rounded-3xl border-0 bg-cream-dark ring-1 ring-gold/40 lg:h-full lg:min-h-[26rem]"
            />
          )}
        </div>

        <p className="mt-10 text-center text-[16px] text-ink/80">
          Dukan nahi aa sakte? Peda ghar mangaiye:{" "}
          {deliveryCities.map((c, i) => (
            <span key={c.slug}>
              {i > 0 && " · "}
              <Link href={`/delivery/${c.slug}`} className="font-bold text-leaf underline underline-offset-4">
                {c.name} mein delivery
              </Link>
            </span>
          ))}
        </p>
      </div>

      <VisitBar />
    </div>
  );
}
