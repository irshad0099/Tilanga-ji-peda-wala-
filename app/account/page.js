import { addressLine } from "@/lib/address";
import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentCustomer } from "@/lib/session.server";
import { ordersForCustomer } from "@/lib/db/customers.server";
import { reviewedOrderIds } from "@/lib/db/reviews.server";
import { getMenuProducts } from "@/lib/db/products.server";
import { orderStages, paymentStatusLabels } from "@/lib/orders";
import { expectedDelivery } from "@/lib/eta";
import { formatRupees } from "@/lib/format";
import { reorderHref } from "@/lib/reorder";
import ProductCard from "@/components/ProductCard";
import LogoutButton from "@/components/account/LogoutButton";
import EmailForm from "@/components/account/EmailForm";
import PushOptIn from "@/components/account/PushOptIn";
import InstallApp from "@/components/InstallApp";

export const metadata = {
  title: "Mere Orders",
  robots: { index: false, follow: false },
};

const STATUS_STYLE = {
  "Payment pending": "bg-mustard/15 text-mustard",
  Placed: "bg-leaf/10 text-leaf",
  Preparing: "bg-haldi/40 text-leaf-dark",
  "Out for Delivery": "bg-[#4F7A1C] text-cream",
  Delivered: "bg-leaf text-cream",
  Cancelled: "bg-[#C23B5A]/10 text-[#C23B5A]",
};

const when = (iso) =>
  new Date(iso).toLocaleString("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" });

function OrderCard({ order, reviewed }) {
  const eta = expectedDelivery(order);
  const stage = orderStages.indexOf(order.status);
  const failed = order.paymentStatus === "failed";
  const status = failed ? "Payment failed" : order.status;
  return (
    <li className="overflow-hidden rounded-2xl border border-gold/40 bg-cream shadow-[0_10px_30px_-18px_rgba(58,42,28,0.35)]">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-dashed border-gold/50 bg-cream-dark/40 px-5 py-3">
        <div>
          <p className="font-display text-lg text-leaf">
            {order.id}
            {order.gift && <span className="ml-2 rounded-full bg-haldi/40 px-2 py-0.5 align-middle font-sans text-[11px] font-bold text-leaf-dark">🎁 Gift</span>}
          </p>
          <p className="text-xs text-ink/55">{when(order.createdAt)}</p>
        </div>
        <span className={`rounded-full px-3 py-1 text-xs font-bold ${STATUS_STYLE[order.status] || "bg-ink/10 text-ink"} ${failed ? "!bg-mustard/15 !text-mustard" : ""}`}>
          {status}
        </span>
      </div>

      <div className="space-y-4 px-5 py-4">
        <ul className="space-y-3">
          {order.items.map((i) => (
            <li key={`${i.slug}:${i.boxes || 1}`} className="flex items-center gap-3">
              <Image src={i.image} alt="" width={96} height={96} className="h-12 w-12 rounded-md object-cover" />
              <span className="flex-1 text-sm">
                <span className="block font-semibold text-ink">{i.name}</span>
                <span className="text-ink/55">{i.weight} × {i.qty}</span>
              </span>
              <span className="text-sm font-semibold">{formatRupees(i.price * i.qty)}</span>
            </li>
          ))}
        </ul>

        <div className="flex flex-wrap items-baseline justify-between gap-2 border-t border-gold/30 pt-3 text-sm">
          <span className="text-ink/65">
            {paymentStatusLabels[order.paymentStatus] || order.paymentStatus}
            {order.deliveryFee > 0 ? ` · delivery ${formatRupees(order.deliveryFee)}` : " · free delivery"}
            {order.discount > 0 ? ` · ${formatRupees(order.discount)} off` : ""}
          </span>
          <span className="font-display text-xl text-leaf">{formatRupees(order.total)}</span>
        </div>

        {stage >= 0 && !failed && (
          <ol className="flex text-center text-[11px]">
            {orderStages.map((s, i) => (
              <li key={s} className="flex-1">
                <div className={`mx-auto h-2.5 w-2.5 rounded-full ${i <= stage ? "bg-olive" : "bg-leaf/20"}`} />
                <p className={`mt-1.5 ${i <= stage ? "font-semibold text-leaf" : "text-ink/45"}`}>{s}</p>
              </li>
            ))}
          </ol>
        )}

        {eta && (
          <p className="rounded-lg bg-butter/60 px-4 py-2.5 text-sm">
            <span className="text-ink/65">{eta.label}: </span>
            <span className="font-bold text-leaf-dark">{eta.text}</span>
          </p>
        )}

        {order.status !== "Cancelled" && order.shipping?.awb && (
          <p className="text-sm text-ink/75">
            {order.shipping.courier} · AWB <span className="font-mono">{order.shipping.awb}</span>
            {order.shipping.trackStatus ? ` · ${order.shipping.trackStatus}` : ""}
          </p>
        )}

        <div className="flex flex-wrap gap-2 pt-1">
          <Link href={`/track-order?id=${order.id}`} className="rounded-lg bg-leaf px-4 py-2 text-sm font-semibold text-cream hover:bg-leaf-dark">
            Track
          </Link>
          <Link
            href={reorderHref(order.items)}
            className="inline-flex items-center gap-1.5 rounded-lg border-2 border-leaf-dark bg-cream px-4 py-1.5 text-sm font-bold text-leaf-dark hover:bg-leaf-dark hover:text-cream"
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M3 12a9 9 0 0 1 15.5-6.2L21 8M21 3v5h-5M21 12a9 9 0 0 1-15.5 6.2L3 16M3 21v-5h5" />
            </svg>
            Phir se order
          </Link>
          {order.status !== "Cancelled" && order.shipping?.trackingUrl && (
            <a href={order.shipping.trackingUrl} target="_blank" rel="noreferrer" className="rounded-lg border-2 border-leaf px-4 py-1.5 text-sm font-semibold text-leaf hover:bg-leaf hover:text-cream">
              Courier tracking →
            </a>
          )}
          {!failed && !["Delivered", "Cancelled"].includes(order.status) && (
            <span className="w-full text-xs text-ink/50">⭐ Deliver hone ke baad yahan review de sakenge</span>
          )}
          {order.status === "Delivered" && (
            <Link
              href={`/review/${order.id}`}
              className={reviewed ? "rounded-lg border-2 border-leaf/30 px-4 py-1.5 text-sm font-semibold text-leaf" : "rounded-lg bg-haldi px-4 py-2 text-sm font-bold text-leaf-dark hover:brightness-95"}
            >
              {reviewed ? "Aapka review" : "⭐ Review dijiye"}
            </Link>
          )}
          {!failed && (
            <Link href={`/invoice/${order.id}`} className="px-2 py-2 text-sm font-semibold text-leaf underline decoration-gold underline-offset-4">
              Invoice
            </Link>
          )}
        </div>
      </div>
    </li>
  );
}

export default async function AccountPage() {
  const customer = await getCurrentCustomer();
  if (!customer) redirect("/login?next=/account");
  const [orders, products, reviewed] = await Promise.all([ordersForCustomer(customer._id), getMenuProducts(), reviewedOrderIds(customer._id)]);
  const active = orders.filter((o) => !["Delivered", "Cancelled"].includes(o.status) && o.paymentStatus !== "failed");
  const past = orders.filter((o) => !active.includes(o));
  const spent = orders.filter((o) => o.status !== "Cancelled" && ["paid", "cod"].includes(o.paymentStatus)).reduce((s, o) => s + o.total, 0);

  return (
    <div className="mx-auto max-w-5xl px-4 pb-24 pt-10 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-extrabold uppercase tracking-[0.16em] text-mustard">Mera account</p>
          <h1 className="mt-1 font-display text-4xl text-leaf sm:text-5xl">Namaste, {customer.name.split(" ")[0]}!</h1>
          <p className="mt-2 text-sm text-ink/65">
            +91 {customer.phone}
            {customer.email ? ` · ${customer.email}` : ""}
            {customer.address ? ` · ${addressLine({ address: customer.address, city: customer.addr?.city })}, ${customer.pincode}` : ""}
          </p>
        </div>
        <LogoutButton className="rounded-lg border-2 border-leaf/30 px-4 py-2 text-sm font-semibold text-leaf hover:border-leaf" />
      </div>

      {!customer.email && <EmailForm />}
      <PushOptIn className="mt-6" />
      <InstallApp className="mt-4" />

      <dl className="mt-8 grid grid-cols-3 gap-3 text-center">
        {[
          ["Kul orders", orders.filter((o) => o.paymentStatus !== "failed").length],
          ["Raste mein", active.length],
          ["Kul kharch", formatRupees(spent)],
        ].map(([k, v]) => (
          <div key={k} className="rounded-2xl border border-gold/40 bg-cream-dark/30 px-3 py-4">
            <dd className="font-display text-2xl text-leaf sm:text-3xl">{v}</dd>
            <dt className="mt-1 text-xs font-semibold text-ink/60">{k}</dt>
          </div>
        ))}
      </dl>

      {orders.length === 0 ? (
        <div className="mt-10 rounded-2xl border-2 border-dashed border-gold/60 p-10 text-center">
          <p className="font-display text-2xl text-leaf">Abhi koi order nahi</p>
          <p className="mt-2 text-sm text-ink/65">Pehla box mangaiye — sab orders yahan dikhenge.</p>
          <Link href="/product/classic-khoya-peda" className="btn-3d mt-5 inline-block rounded-xl bg-leaf px-6 py-3 text-sm font-bold text-cream">
            Peda order kariye
          </Link>
        </div>
      ) : (
        <div id="orders" className="scroll-mt-24">
          {active.length > 0 && (
            <section className="mt-10">
              <h2 className="font-display text-2xl text-leaf">Chal rahe orders</h2>
              <ul className="mt-4 grid gap-5 md:grid-cols-2">{active.map((o) => <OrderCard key={o.id} order={o} reviewed={reviewed.has(o.id)} />)}</ul>
            </section>
          )}
          {past.length > 0 && (
            <section className="mt-10">
              <h2 className="font-display text-2xl text-leaf">Purane orders</h2>
              <ul className="mt-4 grid gap-5 md:grid-cols-2">{past.map((o) => <OrderCard key={o.id} order={o} reviewed={reviewed.has(o.id)} />)}</ul>
            </section>
          )}
        </div>
      )}

      {products.length > 0 && (
        <section className="mt-14">
          <h2 className="font-display text-2xl text-leaf">Phir se mangaiye</h2>
          <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {products.map((p) => <ProductCard key={p.slug} product={p} />)}
          </div>
        </section>
      )}
    </div>
  );
}
