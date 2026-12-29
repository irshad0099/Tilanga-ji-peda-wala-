import { formatRupees } from "@/lib/format";

// Cancellation, delivery and refund rules. Shown on the Terms page and on
// its own Refund & Shipping page, so the two can never say different things.

export function PolicySection({ title, children, id }) {
  return (
    <section id={id} className="scroll-mt-28">
      <h2 className="font-display text-xl text-leaf">{title}</h2>
      <div className="mt-2 space-y-2">{children}</div>
    </section>
  );
}

export default function ShippingRefundSections({ phone, retail }) {
  const free = Number(retail?.freeShippingAbove) || 0;
  const fee = Number(retail?.flatShippingFee) || 0;
  return (
    <>
      <PolicySection title="Cancellation by you" id="cancellation">
        <p>
          We start preparing and packing orders the same day they are placed, so an order cannot be cancelled once it
          has been placed.
        </p>
      </PolicySection>

      <PolicySection title="Delivery" id="delivery">
        <p>
          We deliver within Bihar only. Orders placed before 4 PM are packed and dispatched the same day; later orders
          go the next morning. Bhojpur usually gets its order the same day, the rest of Bihar in 1–2 days.
        </p>
        {free > 0 && fee > 0 && (
          <p>
            Delivery is free on orders above {formatRupees(free)}. Below that, delivery costs {formatRupees(fee)}, shown
            at checkout before you pay.
          </p>
        )}
        <p>
          Orders are handed to a courier or our own delivery staff; delivery times shown on the site and at checkout are
          estimates and can vary with courier availability, weather and local conditions.
        </p>
        <p>
          Please give a complete address and a phone number that will be answered. If a parcel cannot be delivered
          because the address is wrong, or nobody is available, it cannot be re-sent or refunded, as the pedas will not
          stay fresh.
        </p>
      </PolicySection>

      <PolicySection title="Returns & refunds" id="refunds">
        <p>Our pedas are fresh food, so orders cannot be returned or refunded once they have been dispatched.</p>
        <ul className="list-disc space-y-1.5 pl-5">
          <li>
            If we cancel your order ourselves — for example because the day&apos;s batch has sold out — any amount you paid
            online is refunded in full to the original payment method.
          </li>
          <li>
            If your box arrives broken or spoiled, send us a photo on WhatsApp at {phone} within 24 hours of delivery and
            we will send a replacement.
          </li>
          <li>
            Refunds reach your account within <strong>5–7 working days</strong> of our confirming them, depending on your
            bank or UPI app.
          </li>
        </ul>
      </PolicySection>
    </>
  );
}
