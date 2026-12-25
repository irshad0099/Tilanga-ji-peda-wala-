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
      { href: "/tyohar", label: "Tyohaar aur shaadi" },
      { href: "/tyohar/bulk-order", label: "Bulk order" },
    ],
  },
  {
    title: "Explore",
    links: [
      { href: "/#story", label: "About" },
      { href: "/gallery", label: "Gallery" },
      { href: "/contact", label: "Contact & directions" },
      { href: "/track-order", label: "Track order" },
      { href: "/cart", label: "Cart" },
    ],
  },
];

// The three things a customer does from the footer, as full-size buttons.
const action = "flex min-h-11 items-center justify-center gap-2 rounded-xl px-2 text-[15px] font-extrabold transition-colors";

const policies = [
  { href: "/privacy", label: "Privacy policy" },
  { href: "/terms", label: "Terms" },
];

const payApps = [
  { src: "/images/payment-icons/google-pay.png", alt: "Google Pay", w: 38 },
  { src: "/images/payment-icons/phonepe.png", alt: "PhonePe", w: 20 },
  { src: "/images/payment-icons/paytm.png", alt: "Paytm", w: 26 },
];

const heading = "text-[14px] font-extrabold uppercase tracking-[0.14em] text-haldi";
const link = "group inline-flex items-center py-1 text-[16px] font-semibold text-cream/90 transition-colors hover:text-haldi";

function Icon({ children }) {
  return (
    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-haldi/15 text-haldi">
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

/** "Tilanga Ji" once, large and in outline. Behind the footer text on computers, on its own line below it on phones. */
function Watermark({ className = "" }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 1200 262" className={`pointer-events-none block w-full select-none ${className}`}>
      <defs>
        <linearGradient id="ft-name" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#F3D774" stopOpacity="0.75" />
          <stop offset="1" stopColor="#EBC64C" stopOpacity="0.2" />
        </linearGradient>
      </defs>
      <text x="600" y="200" textAnchor="middle" style={{ fontFamily: "var(--font-story)", fontSize: 258 }} fill="#EBC64C" fillOpacity="0.035" stroke="url(#ft-name)" strokeWidth="2">
        Tilanga Ji
      </text>
    </svg>
  );
}

// Footer on every page, kept short: a slim gold WhatsApp strip, links and
// contact details on dark green with the name once behind them, then one row
// with the visitor total and payment options, and the copyright line.
export default async function Footer() {
  const [{ shop, phones, whatsapp }, visitors] = await Promise.all([getSettings(), getVisitorTotal()]);
  const whatsappLink = `https://wa.me/${whatsapp.number}`;
  return (
    <footer className="relative mt-10 bg-[radial-gradient(70%_90%_at_50%_0%,#34551f_0%,transparent_75%),linear-gradient(180deg,#243b14_0%,#16250b_100%)] text-cream">
      <div className="bg-[linear-gradient(100deg,#f8e08d_0%,#ebc64c_50%,#dba934_100%)] text-leaf-dark">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-3.5 sm:px-6 sm:py-5">
          <p className="flex flex-col lg:flex-row lg:items-baseline lg:gap-4">
            <span className="font-story text-[17px] leading-tight sm:text-[28px]">Tilanga Ji parivaar se judiye</span>
            <span className="hidden text-[15px] font-bold text-leaf-dark/85 sm:block">Offers, new batches and festival boxes on WhatsApp.</span>
          </p>
          <a
            href={`${whatsappLink}?text=${encodeURIComponent("Hi! Please add me to Tilanga Ji updates.")}`}
            target="_blank"
            rel="noreferrer"
            aria-label="Join on WhatsApp"
            className="inline-flex shrink-0 items-center gap-2 rounded-full bg-leaf-dark px-4 py-2.5 text-[15px] font-extrabold text-cream transition-colors hover:bg-[#1f3312] sm:px-5"
          >
            <WhatsAppIcon />
            <span>Join<span className="hidden sm:inline"> on WhatsApp</span></span>
          </a>
        </div>
      </div>

      <div className="relative mx-auto flex max-w-7xl flex-col px-5 sm:px-6">
        <Watermark className="order-last opacity-40 lg:absolute lg:inset-0 lg:h-full lg:opacity-[0.13]" />
        <div className="relative grid grid-cols-2 gap-x-6 gap-y-8 py-9 sm:grid-cols-[1fr_1fr_1.8fr] lg:grid-cols-[1.4fr_0.8fr_0.9fr_1.6fr] lg:py-12 lg:gap-x-10">
          <div className="col-span-full flex flex-wrap items-center gap-x-4 gap-y-3 lg:col-span-1 lg:block">
            <div className="flex items-center gap-4">
              <Link href="/" aria-label="Tilangaji home" className="shrink-0 rounded-xl border-2 border-haldi bg-cream px-2 py-1.5">
                <Image src="/images/brand/logo-tilangaji-v2.png" alt="Tilanga Ji Classic Khoya Peda" width={160} height={108} className="h-[76px] w-auto" />
              </Link>
              <p className="font-story text-[22px] leading-snug text-haldi">
                Mashahur Peda
                <span className="block font-body text-[13px] font-extrabold uppercase tracking-[0.14em] text-cream/75">Since 1975</span>
              </p>
            </div>
            <p className="hidden max-w-xs text-[16px] font-medium leading-relaxed text-cream/90 lg:mt-5 lg:block">
              Pure khoya, hand-shaped daily, delivered fresh across Bihar.
            </p>
            <InstallApp pill className="sm:ml-auto lg:ml-0 lg:mt-5" />
          </div>

          {columns.map((c) => (
            <nav key={c.title} aria-label={c.title}>
              <p className={heading}>{c.title}</p>
              <span aria-hidden="true" className="mt-2 block h-[3px] w-8 rounded-full bg-haldi" />
              <ul className="mt-3 space-y-1">
                {c.links.map((l) => (
                  <li key={l.href}>
                    <Link href={l.href} className={link}>
                      <span className="transition-transform group-hover:translate-x-1">{l.label}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}

          <div className="col-span-full sm:col-span-1">
            <p className={heading}>Visit or call us</p>
            <span aria-hidden="true" className="mt-2 block h-[3px] w-8 rounded-full bg-haldi" />
            <ul className="mt-4 space-y-3 text-[16px] font-semibold text-cream/90">
              <li className="flex gap-3">
                <Icon>
                  <path d="M12 21s7-6.2 7-11a7 7 0 1 0-14 0c0 4.8 7 11 7 11z" />
                  <circle cx="12" cy="10" r="2.5" />
                </Icon>
                <span>{shop.address}</span>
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
            </ul>
            <div className="mt-5 grid grid-cols-3 gap-2">
              <a href={`tel:${(phones[0] || "").replace(/[^\d+]/g, "")}`} className={`${action} bg-haldi text-leaf-dark hover:bg-[#f8e08d]`}>
                Call
              </a>
              <a href={whatsappLink} target="_blank" rel="noreferrer" className={`${action} bg-cream text-leaf-dark hover:bg-white`}>
                WhatsApp
              </a>
              <a href={shop.googleMapsUrl || "/contact"} target="_blank" rel="noreferrer" className={`${action} border border-haldi/60 bg-leaf-dark text-haldi hover:bg-haldi hover:text-leaf-dark`}>
                Directions
              </a>
            </div>
          </div>
        </div>

        <div className="relative flex flex-wrap items-center justify-between gap-x-6 gap-y-4 border-t border-haldi/25 py-5 lg:max-[1439px]:pr-20">
          {visitors > 0 && (
            <p className="inline-flex items-center gap-2 rounded-full border border-haldi/40 bg-black/20 px-4 py-1.5 text-[14px] font-bold text-cream/90">
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-haldi" aria-hidden="true">
                <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" />
                <circle cx="12" cy="12" r="3" />
              </svg>
              <span className="text-[18px] font-black leading-none text-haldi">{visitors.toLocaleString("en-IN")}</span>
              website visitors
            </p>
          )}
          <ul aria-label="Secure payment" className="flex flex-wrap gap-2">
            {payApps.map((p) => (
              <li key={p.alt} className="flex h-9 items-center rounded-lg bg-cream px-2.5">
                <Image src={p.src} alt={p.alt} width={p.w} height={20} style={{ height: 18, width: "auto" }} />
              </li>
            ))}
            {["UPI", "Cards", "Netbanking"].map((t) => (
              <li key={t} className="flex h-9 items-center rounded-lg bg-cream px-2.5 text-[13px] font-extrabold text-leaf-dark">
                {t}
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Room on the right for the round WhatsApp button, and below on phones
          and tablets for the sticky order bar. */}
      <div className="relative bg-black/30">
        <div className="mx-auto flex max-w-7xl flex-wrap gap-x-5 gap-y-1.5 pb-24 pl-5 pr-24 pt-3.5 text-[13px] font-semibold text-cream/75 sm:pl-6 lg:pb-3.5">
          <span className="lg:mr-auto">
            © {new Date().getFullYear()} {shop.legalName}
          </span>
          {fssaiLicence && <span>FSSAI Lic. No.: {fssaiLicence}</span>}
          {shop.gstin && <span>GST: {shop.gstin}</span>}
          {policies.map((l) => (
            <Link key={l.href} href={l.href} className="transition-colors hover:text-haldi">
              {l.label}
            </Link>
          ))}
        </div>
      </div>
    </footer>
  );
}
