import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentCustomer } from "@/lib/session.server";
import { getDb, isDbConfigured } from "@/lib/mongodb";
import { isCloudinaryConfigured } from "@/lib/cloudinary.server";
import { reviewsForOrder } from "@/lib/db/reviews.server";
import { reviewThumb } from "@/lib/reviewPhotos";
import ReviewForm from "@/components/review/ReviewForm";

export const metadata = { title: "Review dijiye", robots: { index: false, follow: false } };

const STATUS = {
  pending: { text: "Approval ka intezaar — jaldi website par dikhega", cls: "bg-haldi/40 text-leaf-dark" },
  approved: { text: "✓ Website par live hai", cls: "bg-leaf text-cream" },
  hidden: { text: "Dukaan ne ise website par nahi dikhaya", cls: "bg-ink/10 text-ink/60" },
};

function Box({ children }) {
  return <div className="mx-auto max-w-xl px-4 py-20 text-center sm:px-6">{children}</div>;
}

export default async function ReviewPage({ params }) {
  const { orderId } = await params;
  const customer = await getCurrentCustomer();
  if (!customer) redirect(`/login?next=${encodeURIComponent(`/review/${orderId}`)}`);
  if (!isDbConfigured()) return <Box>Abhi review band hai.</Box>;

  const order = await (await getDb()).collection("orders").findOne({ _id: orderId, customerId: customer._id });
  if (!order) {
    return (
      <Box>
        <h1 className="font-display text-3xl text-leaf">Order nahi mila</h1>
        <p className="mt-3 text-ink/70">Ye order aapke account mein nahi hai.</p>
        <Link href="/account" className="mt-6 inline-block rounded-lg bg-leaf px-6 py-3 font-semibold text-cream">Mere orders</Link>
      </Box>
    );
  }
  if (order.status !== "Delivered") {
    return (
      <Box>
        <h1 className="font-display text-3xl text-leaf">Thoda intezaar kariye 🙏</h1>
        <p className="mt-3 text-ink/70">Order {order._id} deliver hone ke baad yahan review de sakenge. Abhi status: {order.status}.</p>
        <Link href={`/track-order?id=${order._id}`} className="mt-6 inline-block rounded-lg bg-leaf px-6 py-3 font-semibold text-cream">Order track kariye</Link>
      </Box>
    );
  }

  const existing = await reviewsForOrder(order._id, customer._id);
  const photosEnabled = isCloudinaryConfigured();
  // One form per product in the order (a product can appear in two pack sizes).
  const products = [...new Map((order.items || []).map((i) => [i.slug, i])).values()];

  return (
    <div className="mx-auto max-w-2xl px-4 pb-24 pt-10 sm:px-6">
      <p className="text-xs font-extrabold uppercase tracking-[0.16em] text-mustard">Order {order._id}</p>
      <h1 className="mt-1 font-display text-4xl text-leaf sm:text-5xl">Peda kaisa laga?</h1>
      <p className="mt-2 text-[15px] text-ink/65">Aapka review dusre logon ko sahi peda chunne mein madad karta hai. Dhanyavaad! 🙏</p>

      <ul className="mt-8 space-y-6">
        {products.map((item) => {
          const mine = existing.find((r) => r.slug === item.slug);
          return (
            <li key={item.slug} className="rounded-2xl border border-gold/40 bg-cream p-5 shadow-[0_10px_30px_-18px_rgba(58,42,28,0.35)]">
              <div className="mb-4 flex items-center gap-3">
                <Image src={item.image} alt="" width={112} height={112} className="h-14 w-14 rounded-lg object-cover" />
                <div>
                  <p className="font-display text-lg text-leaf">{item.name}</p>
                  <p className="text-sm text-ink/55">{item.weight}</p>
                </div>
              </div>
              {mine ? (
                <div>
                  <p className="text-2xl tracking-wider text-haldi">
                    {"★".repeat(mine.rating)}
                    <span className="text-ink/15">{"★".repeat(5 - mine.rating)}</span>
                  </p>
                  {mine.text && <p className="mt-2 whitespace-pre-line text-[15px] text-ink/80">{mine.text}</p>}
                  {mine.photos?.length > 0 && (
                    <div className="mt-3 flex gap-2">
                      {mine.photos.map((p) => (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img key={p.id} src={reviewThumb(mine.cloud, p.id, 160)} alt="" className="h-20 w-20 rounded-lg object-cover" />
                      ))}
                    </div>
                  )}
                  <p className={`mt-3 inline-block rounded-full px-3 py-1 text-xs font-bold ${STATUS[mine.status]?.cls}`}>{STATUS[mine.status]?.text}</p>
                </div>
              ) : (
                <ReviewForm orderId={order._id} slug={item.slug} productName={item.name} photosEnabled={photosEnabled} />
              )}
            </li>
          );
        })}
      </ul>

      <Link href="/account" className="mt-8 inline-block text-sm font-semibold text-leaf underline decoration-gold underline-offset-4">
        ← Mere orders
      </Link>
    </div>
  );
}
