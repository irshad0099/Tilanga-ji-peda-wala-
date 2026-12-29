"use client";

import { addressLine } from "@/lib/address";
import { useEffect, useState } from "react";
import Link from "next/link";
import { findOrder, orderStages, paymentStatusLabels } from "@/lib/orders";
import { formatRupees } from "@/lib/format";
import { expectedDelivery } from "@/lib/eta";

export default function TrackOrderPage() {
  const [orderId, setOrderId] = useState("");
  const [order, setOrder] = useState(null);
  const [searched, setSearched] = useState(false);
  const [searching, setSearching] = useState(false);

  async function search(id) {
    setSearching(true);
    const found = await findOrder(id);
    setOrder(found || null);
    setSearched(true);
    setSearching(false);
  }

  function handleSearch(e) {
    e.preventDefault();
    search(orderId);
  }

  // /track-order?id=TJ-123456 (from My Orders and the order-placed page).
  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get("id");
    if (id) {
      setOrderId(id);
      search(id);
    }
  }, []);

  const currentStageIndex = order ? orderStages.indexOf(order.status) : -1;
  const eta = expectedDelivery(order);
  const unpaid = ["awaiting_payment", "failed"].includes(order?.paymentStatus);
  const lines = order ? order.items.map((i) => ({ label: `${i.name} × ${i.qty}`, amount: i.price * i.qty })) : [];

  return (
    <div className="mx-auto max-w-2xl px-4 py-16 sm:px-6">
      <div className="text-center">
        <h1 className="font-display text-3xl text-leaf">Track Your Order</h1>
        <p className="mt-3 text-[15px] text-ink/70">
          Enter the order ID you received at checkout (for example, TJ-482913).{" "}
          <Link href="/account" className="font-semibold text-leaf underline underline-offset-4">Login karke saare orders dekhein</Link>
        </p>
      </div>

      <form onSubmit={handleSearch} className="mx-auto mt-8 flex max-w-md gap-3">
        <input
          value={orderId}
          onChange={(e) => setOrderId(e.target.value)}
          placeholder="TJ-XXXXXX"
          className="w-full rounded-lg border border-leaf/30 bg-cream px-4 py-2.5 text-[15px] outline-none focus:border-leaf"
        />
        <button
          type="submit"
          disabled={searching}
          className="shrink-0 rounded-lg bg-leaf px-5 py-2.5 text-sm font-semibold text-cream hover:bg-leaf-dark disabled:opacity-60"
        >
          {searching ? "Searching…" : "Track"}
        </button>
      </form>

      {searched && !order && !searching && (
        <p className="mt-6 text-center text-[15px] text-mustard">
          No order found with that ID.
        </p>
      )}

      {order && (
        <div className="mt-10 rounded-xl border border-gold/30 bg-cream-dark/30 p-6">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="font-display text-xl text-leaf">
              {order.id}
            </h2>
            <span className="text-sm text-ink/60">
              {new Date(order.date).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
            </span>
          </div>

          {order.status === "Cancelled" ? (
            <p className="mt-6 rounded-lg border border-[#C23B5A]/30 bg-[#C23B5A]/5 p-4 text-sm text-ink/80">
              This order has been cancelled.
              {order.paymentStatus === "paid" && " Your online payment will be refunded in full to the original payment method."}{" "}
              Please call or WhatsApp the shop if you have any questions.
            </p>
          ) : unpaid ? (
            <p className="mt-6 rounded-lg border border-mustard/40 bg-mustard/5 p-4 text-sm text-ink/80">
              The online payment for this order wasn&apos;t completed, so it hasn&apos;t been placed.
              Please order again from the menu, or call the shop if money was deducted.
            </p>
          ) : (
            <ol className="mt-6 flex justify-between text-center text-xs">
              {orderStages.map((stage, i) => (
                <li key={stage} className="flex-1">
                  <div className={`mx-auto h-3 w-3 rounded-full ${i <= currentStageIndex ? "bg-olive" : "bg-leaf/20"}`} />
                  <p className={`mt-2 ${i <= currentStageIndex ? "font-semibold text-leaf" : "text-ink/50"}`}>{stage}</p>
                </li>
              ))}
            </ol>
          )}

          {eta && (
            <p className="mt-6 rounded-lg bg-butter/60 px-4 py-3 text-center text-[15px]">
              <span className="text-ink/65">{eta.label}: </span>
              <span className="font-bold text-leaf-dark">{eta.text}</span>
              {eta.label !== "Delivered" && <span className="mt-0.5 block text-xs text-ink/55">Courier din batate hain, time nahi. Delivery wale din &quot;Out for Delivery&quot; dikhega.</span>}
            </p>
          )}

          <ul className="mt-8 space-y-2 border-t border-gold/30 pt-4 text-sm">
            {lines.map((l) => (
              <li key={l.label} className="flex justify-between">
                <span>{l.label}</span>
                <span>{formatRupees(l.amount)}</span>
              </li>
            ))}
          </ul>
          <div className="mt-3 flex justify-between border-t border-gold/30 pt-3 text-base font-semibold text-leaf">
            <span>Total</span>
            <span>{formatRupees(order.total)}</span>
          </div>

          <dl className="mt-4 space-y-1 text-sm text-ink/70">
            <div className="flex justify-between gap-4">
              <dt>Payment</dt>
              <dd className="text-right">
                {order.paymentStatus === "paid" && <span className="text-leaf">✓ </span>}
                {paymentStatusLabels[order.paymentStatus] || order.paymentStatus}
              </dd>
            </div>
            {order.razorpayPaymentId && (
              <div className="flex justify-between gap-4">
                <dt>Payment ID</dt>
                <dd className="text-right font-mono text-[13px]">{order.razorpayPaymentId}</dd>
              </div>
            )}
          </dl>

          {/* Set by the admin dashboard when a courier is booked or the shop's
              own delivery person takes the box. */}
          {order.status !== "Cancelled" && order.shipping?.awb && (
            <div className="mt-5 rounded-lg border border-leaf/20 bg-cream p-4 text-sm">
              <p className="font-semibold text-leaf">Shipped with {order.shipping.courier}</p>
              <p className="mt-0.5 font-mono text-[13px] text-ink/70">AWB {order.shipping.awb}</p>
              {order.shipping.trackStatus && <p className="mt-1 text-ink/70">Latest: {order.shipping.trackStatus}</p>}
              <a
                href={order.shipping.trackingUrl}
                target="_blank"
                rel="noreferrer"
                className="mt-3 inline-block rounded-md bg-leaf px-4 py-2 text-sm font-semibold text-cream hover:bg-leaf-dark"
              >
                Track with the courier →
              </a>
            </div>
          )}
          {order.status !== "Cancelled" && order.shipping?.provider === "local" && order.status !== "Delivered" && (
            <p className="mt-5 rounded-lg border border-leaf/20 bg-cream p-4 text-sm text-ink/80">
              🛵 Our own delivery person is bringing your order today.
            </p>
          )}

          <p className="mt-4 text-sm text-ink/60">
            Delivering to {addressLine(order.customer)} — {order.customer?.pincode}
          </p>

          <Link
            href={`/invoice/${order.id}`}
            className="mt-5 inline-block rounded-lg border-2 border-leaf px-5 py-2.5 text-sm font-semibold text-leaf hover:bg-leaf hover:text-cream"
          >
            View / download invoice
          </Link>
        </div>
      )}
    </div>
  );
}
