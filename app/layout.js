import "./globals.css";
import { cookies } from "next/headers";
import { Hind, Nunito, Rozha_One } from "next/font/google";
import { CartProvider } from "@/context/CartContext";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import AnnouncementBar from "@/components/AnnouncementBar";
import WhatsAppFloatButton from "@/components/WhatsAppFloatButton";
import MobileOrderBar from "@/components/MobileOrderBar";
import PauseOffscreen from "@/components/PauseOffscreen";
import Splash from "@/components/Splash";
import CartDrawer from "@/components/CartDrawer";
import VisitTracker from "@/components/VisitTracker";

// Footer (and several pages) read live product/settings data from MongoDB
// on every render. Force the whole app to render per-request rather than
// being statically prerendered at build time, so admin dashboard edits (price,
// stock, UPI ID, WhatsApp number, ...) show up immediately everywhere
// instead of only after the next deploy.
export const dynamic = "force-dynamic";

// Self-hosted by next/font: no render-blocking request to Google and no text
// jump when the font arrives. Nunito is the face of the whole site and is
// preloaded; Hind (Devanagari) and Rozha One (story headings) load on use.
// globals.css reads these through --font-display / --font-body / --font-story.
const nunito = Nunito({ subsets: ["latin"], variable: "--font-nunito", display: "swap" });
const hind = Hind({ subsets: ["latin", "devanagari"], weight: ["400", "500", "600", "700"], variable: "--font-hind", display: "swap", preload: false });
const rozha = Rozha_One({ subsets: ["latin", "devanagari"], weight: "400", variable: "--font-rozha", display: "swap", preload: false });

// People search "tilanga ji ka peda" (Search Console, Dec 2026), so the title
// says it that way; the brand spelling follows.
const SITE_TITLE = "Tilanga Ji Ka Peda, Sakaddi: Order Online | Tilangaji";
const SITE_DESCRIPTION =
  "Tilanga Ji ka peda, Sakaddi ka mashahur since 1975. Pure khoya aur desi ghee, roz haath se bana. Online order kariye, poore Bihar mein delivery, UPI ya card se payment.";

// metadataBase makes every image/canonical URL absolute — WhatsApp and
// Facebook need that to show the link preview (app/opengraph-image.jpg).
export const metadata = {
  metadataBase: new URL("https://tilangaji.com"),
  title: {
    default: SITE_TITLE,
    template: "%s | Tilangaji Peda, Sakaddi",
  },
  description: SITE_DESCRIPTION,
  keywords: ["Tilanga Ji ka peda", "Sakaddi peda", "Tilangaji", "khoya peda", "desi ghee peda", "Bhojpur peda", "Ara peda", "Bihar sweets online", "peda delivery Bihar"],
  alternates: { canonical: "/" },
  openGraph: {
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    url: "/",
    siteName: "Tilangaji Peda",
    locale: "en_IN",
    type: "website",
  },
  twitter: { card: "summary_large_image" },
  // Google Search Console: paste the HTML-tag token into GOOGLE_SITE_VERIFICATION
  // (Vercel env) — or verify by DNS TXT instead and leave it unset.
  ...(process.env.GOOGLE_SITE_VERIFICATION ? { verification: { google: process.env.GOOGLE_SITE_VERIFICATION } } : {}),
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Tilanga Ji",
  },
};

export const viewport = {
  themeColor: "#2F4A1D",
};

export default async function RootLayout({ children }) {
  // Only whether a session cookie exists — the header just picks its label.
  const loggedIn = (await cookies()).has("tj_session");
  return (
    // suppressHydrationWarning: the splash script tags <html> before React loads.
    <html lang="en" suppressHydrationWarning className={`h-full antialiased ${nunito.variable} ${hind.variable} ${rozha.variable}`}>
      <body className="flex min-h-full flex-col">
        <Splash />
        <CartProvider>
          <AnnouncementBar />
          <Navbar loggedIn={loggedIn} />
          <main className="flex-1">{children}</main>
          <Footer />
          <WhatsAppFloatButton />
          <MobileOrderBar />
          <CartDrawer />
          <PauseOffscreen />
          <VisitTracker />
        </CartProvider>
      </body>
    </html>
  );
}
