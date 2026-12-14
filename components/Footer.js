import Link from "next/link";
import Image from "next/image";
import InstallApp from "@/components/InstallApp";
import { getSettings } from "@/lib/db/settings.server";
import { getVisitorTotal } from "@/lib/visitor.server";
import { fssaiLicence } from "@/lib/content";

const columns = [
  {
    title: "Products",
    links: [
      { href: "/product/classic-khoya-peda", label: "Classic Khoya Peda" },
      { href: "/menu", label: "Order online" },
      { href: "/delivery/ara", label: "Ara delivery" },
      { href: "/delivery/patna", label: "Patna delivery" },
    ],
  },
  {
    title: "Explore",
    links: [
      { href: "/#story", label: "Our story" },
      { href: "/gallery", label: "Gallery" },
      { href: "/contact", label: "Contact & directions" },
      { href: "/track-order", label: "Track order" },
      { href: "/cart", label: "Cart" },
    ],
  },
  {
    title: "Policies",
    links: [
      { href: "/privacy", label: "Privacy policy" },
      { href: "/terms", label: "Terms" },
    ],
  },
];

const payApps = [
  { src: "/images/payment-icons/google-pay.png", alt: "Google Pay", w: 38 },
  { src: "/images/payment-icons/phonepe.png", alt: "PhonePe", w: 20 },
  { src: "/images/payment-icons/paytm.png", alt: "Paytm", w: 26 },
];

const heading = "text-[13px] font-extrabold uppercase tracking-[0.14em] text-haldi";
const link = "group inline-flex items-center text-[15px] font-semibold text-cream/80 transition-colors hover:text-haldi";

function Icon({ children }) {
  return (
    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-haldi/40 bg-haldi/10 text-haldi">
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        {children}
      </svg>
    </span>
  );
}

function WhatsAppIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12 2a10 10 0 0 0-8.6 15L2 22l5.2-1.4A10 10 0 1 0 12 2zm0 18.2c-1.5 0-3-.4-4.200-1.200l-.3-.2-3.100.800.800-3-.2-.3A8.200 8.200 0 1 1 12 20.200zm4.500-6.100c-.2-.1-1.500-.7-1.700-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1-.7-.3-1.400-.7-2-1.300-.6-.5-1-1.100-1.400-1.800-.1-.2 0-.4.1-.5l.4-.5.2-.4v-.4l-.8-1.800c-.2-.5-.4-.4-.6-.4h-.5c-.2 0-.4.1-.6.3-.7.7-1 1.500-1 2.400.1 1 .5 2 1.100 2.800 1.100 1.700 2.700 3 4.500 3.700 1.200.5 1.700.500 2.300.4.700-.1 1.500-.6 1.700-1.200.2-.6.2-1.100.2-1.200-.1-.2-.3-.3-.5-.4z" />
    </svg>
  );
}

/** Gold mandala, faint, behind the footer. */
function Mandala({ className }) {
  const petals = (n, d) => Array.from({ length: n }, (_, i) => <path key={i} d={d} transform={`rotate(${(i * 360) / n})`} />);
  return (
    <svg viewBox="-200 -200 400 400" fill="none" stroke="#E9C35A" strokeWidth="1.2" className={`absolute ${className}`}>
      <circle r="197" />
      <circle r="190" />
      <circle r="140" />
      <circle r="90" />
      {petals(32, "M0-141C12-155 12-173 0-189C-12-173-12-155 0-141Z")}
      {petals(20, "M0-92C17-106 17-123 0-138C-17-123-17-106 0-92Z")}
      {petals(12, "M0-30C18-50 18-70 0-88C-18-70-18-50 0-30Z")}
    </svg>
  );
}

/** One side of the laurel around the visitor total. */
function Laurel({ flip = false }) {
  return (
    <svg width="34" height="76" viewBox="0 0 34 76" fill="#E9C35A" style={flip ? { transform: "scaleX(-1)" } : undefined} className="shrink-0" aria-hidden="true">
      <path d="M31 73C12 62 5 38 18 6" fill="none" stroke="#E9C35A" strokeWidth="1.6" strokeLinecap="round" />
      {[[24, 67, 28], [15, 57, 48], [10, 45, 68], [9, 32, 88], [12, 19, 108], [19, 7, 130]].map(([x, y, r]) => (
        <g key={y} transform={`translate(${x} ${y}) rotate(${r})`}>
          <path d="M0 0C-4-5-13-5-17 0C-13 4-4 4 0 0Z" transform="rotate(8)" />
          <path d="M1 0C4-5 11-5 14-1C11 3 5 4 1 0Z" transform="rotate(-28)" opacity=".75" />
        </g>
      ))}
    </svg>
  );
}

// Footer on every page: a gold WhatsApp invitation with the peda box standing
// out of it, then links and contact details on dark green, the visitor total
// in a laurel, the payment options and the copyright line.
export default async function Footer() {
  const [{ shop, phones, whatsapp }, visitors] = await Promise.all([getSettings(), getVisitorTotal()]);
  const whatsappLink = `https://wa.me/${whatsapp.number}`;
  return (
    <footer className="relative mt-5 bg-[linear-gradient(180deg,#33521f_0%,#23390f_45%,#16250b_100%)] text-cream">
      {/* Scalloped edge, like the border on the peda box. */}
      <svg aria-hidden="true" width="100%" height="20" className="absolute inset-x-0 -top-[19px] block">
        <defs>
          <pattern id="ft-scallop" width="44" height="20" patternUnits="userSpaceOnUse">
            <path d="M0 21V17A22 15 0 0 1 44 17V21Z" fill="#33521f" />
            <path d="M0 17A22 15 0 0 1 44 17" fill="none" stroke="#EBC64C" strokeWidth="2.5" />
          </pattern>
        </defs>
        <rect width="100%" height="20" fill="url(#ft-scallop)" />
      </svg>
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <Mandala className="-left-64 top-40 w-[620px] opacity-[0.13]" />
        <Mandala className="-right-64 bottom-0 w-[620px] opacity-[0.13]" />
      </div>

      <div className="relative mx-auto max-w-7xl px-5 sm:px-6">
        <div className="pt-28 sm:pt-16">
          <div className="relative rounded-3xl bg-[linear-gradient(115deg,#f8e08d_0%,#ebc64c_45%,#d9a52f_100%)] px-6 pb-7 pt-28 text-center text-leaf-dark shadow-[0_24px_50px_-20px_rgba(0,0,0,0.6)] sm:py-9 sm:pl-[290px] sm:pr-8 sm:text-left lg:flex lg:items-center lg:justify-between lg:gap-8 lg:pl-[330px] lg:pr-10">
            <Image
              src="/images/peda/box-cutout.webp"
              alt="Tilangaji Classic Khoya Peda box"
              width={760}
              height={741}
              sizes="290px"
              className="absolute -top-20 left-1/2 w-[190px] -translate-x-1/2 drop-shadow-[0_16px_16px_rgba(60,30,0,0.45)] sm:-bottom-4 sm:left-6 sm:top-auto sm:w-[245px] sm:translate-x-0 lg:left-8 lg:w-[270px]"
            />
            <div>
              <p className="font-story text-[28px] leading-tight sm:text-[32px] lg:text-[36px]">Tilanga Ji parivaar se judiye</p>
              <p className="mt-1.5 text-[15px] font-bold text-leaf-dark/85">Offers, new batches and festival boxes, straight on WhatsApp.</p>
            </div>
            <a
              href={`${whatsappLink}?text=${encodeURIComponent("Hi! Please add me to Tilanga Ji updates.")}`}
              target="_blank"
              rel="noreferrer"
              className="mt-5 inline-flex shrink-0 items-center gap-2.5 rounded-xl bg-leaf-dark px-6 py-3.5 text-[15px] font-extrabold text-cream shadow-lg transition hover:-translate-y-0.5 hover:bg-[#1f3312] lg:mt-0"
            >
              <WhatsAppIcon />
              Join on WhatsApp
            </a>
          </div>
        </div>

        <div className="grid gap-x-12 gap-y-10 pb-11 pt-12 lg:grid-cols-[1.1fr_1.45fr_1.25fr]">
          <div>
            <div className="flex items-center gap-4">
              <Link href="/" aria-label="Tilangaji home" className="shrink-0 rounded-2xl border-2 border-haldi bg-cream px-3 py-2 shadow-lg">
                <Image src="/images/brand/logo-tilangaji.png" alt="Tilangaji Desi Ghee Peda" width={160} height={143} className="h-[84px] w-auto" />
              </Link>
              <p className="font-story text-[22px] leading-snug text-haldi">
                Mashahur Peda
                <span className="mt-1 block font-body text-[13px] font-extrabold uppercase tracking-[0.14em] text-cream/75">Since 1975</span>
              </p>
            </div>
            <p className="mt-5 max-w-sm text-[15px] font-medium leading-relaxed text-cream/80">
              Bihar&apos;s mashahur peda from the Ara–Patna highway. Pure khoya, hand-shaped daily, delivered fresh across Bihar.
            </p>
            <InstallApp className="mt-6 max-w-sm !bg-cream text-ink" />
          </div>

          <nav aria-label="Footer" className="grid grid-cols-2 gap-x-6 gap-y-8 sm:grid-cols-3">
            {columns.map((c) => (
              <div key={c.title}>
                <p className={heading}>{c.title}</p>
                <span aria-hidden="true" className="mt-2 block h-[3px] w-8 rounded-full bg-haldi" />
                <ul className="mt-4 space-y-3">
                  {c.links.map((l) => (
                    <li key={l.href}>
                      <Link href={l.href} className={link}>
                        <span className="transition-transform group-hover:translate-x-1">{l.label}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>

          <div className="h-fit rounded-2xl border border-haldi/35 bg-black/20 p-5 sm:p-6">
            <p className={heading}>Visit or call us</p>
            <ul className="mt-4 space-y-4 text-[15px] font-semibold text-cream/85">
              <li className="flex gap-3">
                <Icon>
                  <path d="M12 21s7-6.2 7-11a7 7 0 1 0-14 0c0 4.8 7 11 7 11z" />
                  <circle cx="12" cy="10" r="2.5" />
                </Icon>
                <span>
                  <span className="block font-extrabold text-cream">{shop.legalName}</span>
                  {shop.address}
                </span>
              </li>
              {shop.hours && (
                <li className="flex items-center gap-3">
                  <Icon>
                    <circle cx="12" cy="12" r="9" />
                    <path d="M12 7v5l3 2" />
                  </Icon>
                  {shop.hours}
                </li>
              )}
              <li className="flex items-center gap-3">
                <Icon>
                  <path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2" />
                </Icon>
                <span className="flex flex-wrap gap-x-4 gap-y-1">
                  {phones.map((p) => (
                    <a key={p} href={`tel:${p.replace(/[^\d+]/g, "")}`} className="whitespace-nowrap transition-colors hover:text-haldi">
                      {p}
                    </a>
                  ))}
                </span>
              </li>
              <li className="flex items-center gap-3">
                <Icon>
                  <path d="M4 20l1.3-4A8 8 0 1 1 8 18.7z" />
                </Icon>
                <a href={whatsappLink} target="_blank" rel="noreferrer" className="transition-colors hover:text-haldi">
                  WhatsApp the shop
                </a>
              </li>
            </ul>
            {(shop.gstin || fssaiLicence) && (
              <p className="mt-5 border-t border-cream/15 pt-4 text-[13px] font-medium leading-relaxed text-cream/70">
                {shop.gstin && <span className="block">GST: {shop.gstin}</span>}
                {fssaiLicence && <span className="block">FSSAI Lic. No.: {fssaiLicence}</span>}
              </p>
            )}
          </div>
        </div>

        {visitors > 0 && (
          <div className="flex items-center gap-5">
            <span aria-hidden="true" className="h-px flex-1 bg-gradient-to-r from-transparent to-haldi/60" />
            <div className="flex items-center gap-3">
              <Laurel />
              <div className="text-center">
                <span className="sr-only">{visitors.toLocaleString("en-IN")} website visitors</span>
                <p aria-hidden="true" className="flex items-end justify-center gap-1.5">
                  {[...visitors.toLocaleString("en-IN")].map((ch, i) =>
                    ch === "," ? (
                      <span key={i} className="text-2xl font-black text-haldi">,</span>
                    ) : (
                      <span key={i} className="flex h-12 w-9 items-center justify-center rounded-lg bg-[linear-gradient(180deg,#fbe9a6_0%,#f1d268_49%,#dcae38_51%,#ebc64c_100%)] text-[30px] font-black text-leaf-dark shadow-[0_5px_10px_rgba(0,0,0,0.4)]">
                        {ch}
                      </span>
                    )
                  )}
                </p>
                <p aria-hidden="true" className="mt-2 text-[13px] font-extrabold uppercase tracking-[0.14em] text-cream">Website visitors</p>
              </div>
              <Laurel flip />
            </div>
            <span aria-hidden="true" className="h-px flex-1 bg-gradient-to-l from-transparent to-haldi/60" />
          </div>
        )}

        <div className="flex flex-col items-center gap-3 pb-9 pt-7 sm:flex-row sm:justify-center sm:gap-4">
          <p className="text-[13px] font-bold text-cream/75">Secure payment</p>
          <ul className="flex flex-wrap justify-center gap-2">
            {payApps.map((p) => (
              <li key={p.alt} className="flex h-9 items-center rounded-lg bg-cream px-2.5 sm:px-3">
                <Image src={p.src} alt={p.alt} width={p.w} height={20} style={{ height: 18, width: "auto" }} />
              </li>
            ))}
            {["UPI", "Cards", "COD"].map((t) => (
              <li key={t} className="flex h-9 items-center rounded-lg bg-cream px-2.5 text-[13px] font-extrabold text-leaf-dark sm:px-3">
                {t}
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Room on the right for the round WhatsApp button, and below on phones
          and tablets for the sticky order bar. */}
      <div className="relative border-t border-haldi/25 bg-black/30">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 pb-24 pl-5 pr-24 pt-5 text-[13px] font-semibold text-cream/75 sm:flex-row sm:items-center sm:justify-between sm:pl-6 lg:pb-5">
          <span>
            © {new Date().getFullYear()} {shop.legalName}. All rights reserved.
          </span>
          <span>Made in Sakaddi, Bihar</span>
          <a href="#" className="w-fit transition-colors hover:text-haldi">
            Back to top ↑
          </a>
        </div>
      </div>
    </footer>
  );
}
