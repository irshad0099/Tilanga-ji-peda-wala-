import Link from "next/link";
import MenuCounter from "@/components/menu/MenuCounter";
import { getMenuProducts } from "@/lib/db/products.server";
import { getSettings } from "@/lib/db/settings.server";
import { packsFor } from "@/lib/packs";
import { formatRupees } from "@/lib/format";
import { onlineDiscountLabel } from "@/lib/pricing";

export const metadata = {
  title: "Order Peda Online",
  description: "Order the Classic Khoya Peda from Sakaddi online — pure khoya and desi ghee, delivered fresh across Bihar.",
  alternates: { canonical: "/menu" },
};

// The menu is an order counter: each product we deliver with its pack
// sizes, price and buttons, so ordering takes one tap from here. The
// header's search lands here with ?q=.
export default async function MenuPage({ searchParams }) {
  const [products, settings, params] = await Promise.all([getMenuProducts(), getSettings(), searchParams]);
  const q = String(params?.q || "").trim().toLowerCase();
  const matches = q ? products.filter((p) => `${p.name} ${p.hindiName || ""} ${p.category}`.toLowerCase().includes(q)) : products;
  const shown = matches.length ? matches : products;

  const { retail } = settings;
  const off = onlineDiscountLabel(retail);
  const facts = [
    retail.freeShippingAbove > 0 &&
      `${formatRupees(retail.freeShippingAbove)} se upar delivery free, usse kam par ${formatRupees(retail.flatShippingFee)}`,
    off && `Online payment par ${off}`,
    "Sirf online payment: UPI, card, netbanking",
    "Abhi delivery sirf Bihar mein",
  ].filter(Boolean);

  return (
    <div className="mx-auto max-w-6xl px-4 pb-20 pt-8 sm:px-6 sm:pt-12">
      {q && !matches.length && (
        <p className="mb-8 rounded-2xl bg-butter px-4 py-3 text-[15px] font-semibold text-ink/80">
          &ldquo;{params.q}&rdquo; abhi online nahi milta. Ghar tak hum yeh peda bhejte hain; baaki mithai ke liye{" "}
          <Link href="/contact" className="font-bold text-leaf underline underline-offset-4">dukaan par aaiye</Link>.
        </p>
      )}
      <div className="space-y-20">
        {shown.map((product, i) => (
          <MenuCounter key={product.slug} product={product} packs={packsFor(product)} facts={facts} priority={i === 0} />
        ))}
      </div>
    </div>
  );
}
