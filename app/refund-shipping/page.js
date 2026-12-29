import { getSettings } from "@/lib/db/settings.server";
import ShippingRefundSections from "@/components/policy/ShippingRefund";

export const metadata = {
  title: "Refund & Shipping Policy",
  description: "Where we deliver, how fast, delivery charges, cancellation, and when refunds reach you (5–7 working days).",
  alternates: { canonical: "/refund-shipping" },
};

export default async function RefundShippingPage() {
  const { shop, phones, retail } = await getSettings();
  const phone = phones[0];

  return (
    <div className="mx-auto max-w-2xl px-4 py-16 sm:px-6">
      <h1 className="font-display text-3xl text-leaf">Refund &amp; Shipping Policy</h1>
      <p className="mt-2 text-sm text-ink/50">Last updated: 29 December 2026</p>

      <div className="mt-8 space-y-7 text-[15px] leading-relaxed text-ink/80">
        <p>
          These rules apply to orders placed on this website with <strong>{shop.legalName}</strong>. They are also part of
          our{" "}
          <a href="/terms" className="font-semibold text-leaf underline decoration-haldi decoration-2 underline-offset-2">
            Terms &amp; Conditions
          </a>
          .
        </p>

        <ShippingRefundSections phone={phone} retail={retail} />

        <section>
          <h2 className="font-display text-xl text-leaf">Questions</h2>
          <p className="mt-2">
            Call or WhatsApp us at <strong>{phone}</strong> ({shop.hours.replace(/^Open /, "")}). We aim to reply within
            48 hours.
          </p>
        </section>
      </div>
    </div>
  );
}
