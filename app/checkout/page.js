"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useCart } from "@/context/CartContext";
import { formatRupees } from "@/lib/format";
import { estimateDelivery } from "@/lib/shipping";
import { cartKg, isOverKgLimit, onlineDiscountLabel, orderTotals } from "@/lib/pricing";
import KgLimitNote from "@/components/KgLimitNote";
import { rememberOrder } from "@/lib/orders";
import { useSettings } from "@/lib/useSettings";
import { retailOrderWhatsappLink } from "@/lib/whatsapp";
import PaymentLogos from "@/components/PaymentLogos";
import InvoicePreview from "@/components/InvoicePreview";
import Confetti from "@/components/Confetti";
import LoginForm from "@/components/account/LoginForm";
import PushOptIn from "@/components/account/PushOptIn";
import { EMPTY_ADDRESS, STATE, addressErrors, tidyAddress } from "@/lib/address";
import { GIFT_MESSAGE_MAX, tidyGift } from "@/lib/gift";

// The address boxes, top to bottom.
const FIELD_ORDER = ["name", "phone", "pincode", "city", "house", "area", "landmark", "altPhone", "workName"];

const RAZORPAY_SCRIPT = "https://checkout.razorpay.com/v1/checkout.js";

function loadRazorpay() {
  if (typeof window === "undefined") return Promise.resolve(false);
  if (window.Razorpay) return Promise.resolve(true);
  return new Promise((resolve) => {
    const script = document.createElement("script");
    script.src = RAZORPAY_SCRIPT;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

async function postJson(url, body) {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  return { ok: res.ok, data };
}

export default function CheckoutPage() {
  const { items, subtotal, clearCart, hydrated } = useCart();
  const { settings } = useSettings();
  const { retail, whatsapp, shop, payments } = settings;

  const [form, setForm] = useState({ name: "", phone: "", pincode: "", ...EMPTY_ADDRESS });
  // True while the city box holds what the pincode filled in (a new pincode
  // may then replace it); false once the customer types their own.
  const cityAuto = useRef(false);
  const [errors, setErrors] = useState({});
  // Gift order: packed without the bill or any price, message on a card.
  const [gift, setGift] = useState({ on: false, message: "" });
  const [busy, setBusy] = useState(""); // "" | "placing" | "opening" | "verifying" | "switching"
  const [formError, setFormError] = useState("");
  // An online order that exists on the server but isn't paid yet.
  const [pending, setPending] = useState(null); // { order, razorpay, error }
  const [placed, setPlaced] = useState(null);
  // The signed-in customer. Ordering needs an account, so guests see
  // Login / Sign up first.
  const [me, setMe] = useState(null);
  const [meLoaded, setMeLoaded] = useState(false);

  useEffect(() => {
    let live = true;
    fetch("/api/account/me", { cache: "no-store" })
      .then((r) => r.json())
      .then(({ customer }) => {
        if (!live) return;
        setMeLoaded(true);
        if (!customer) return;
        setMe(customer);
        // The last address, in parts; older accounts have only one line, which
        // goes in the first box for the customer to split up.
        const saved = customer.addr || (customer.address ? { house: customer.address.slice(0, 120) } : {});
        setForm((f) => {
          const touched = f.house || f.area || f.city;
          return {
            ...f,
            name: f.name || customer.name || "",
            phone: f.phone || customer.phone || "",
            pincode: f.pincode || customer.pincode || "",
            ...(touched ? {} : { ...EMPTY_ADDRESS, ...saved }),
          };
        });
      })
      .catch(() => live && setMeLoaded(true));
    return () => {
      live = false;
    };
  }, []);

  // Cash on delivery is switched off: every order is paid online.
  const method = "online";
  const kg = cartKg(items);
  const overKg = isOverKgLimit(kg, retail);
  const { deliveryFee, discount, offOnline, full, total } = orderTotals(subtotal, retail, method);
  const offLabel = onlineDiscountLabel(retail);
  const estimate = form.pincode.length === 6 ? estimateDelivery(form.pincode) : null;

  // India Post check while typing: catches a wrong pincode before ordering.
  // { code, status: "checking" | "ok" | "bad" | "unknown", text }
  const [pin, setPin] = useState(null);
  useEffect(() => {
    const code = form.pincode;
    if (!/^[1-9]\d{5}$/.test(code) || !estimateDelivery(code)) return;
    let live = true;
    setPin({ code, status: "checking" });
    fetch(`/api/pincode?code=${code}`)
      .then((r) => r.json())
      .then((d) => {
        if (!live) return;
        if (d.valid === false) setPin({ code, status: "bad", text: "Ye pincode India Post mein nahi mila. Sahi pincode daaliye." });
        else if (d.valid && !d.deliverable) setPin({ code, status: "bad", text: `Ye pincode ${d.state} ka hai — abhi sirf Bihar mein delivery hai.` });
        else if (d.valid) {
          setPin({ code, status: "ok", text: [d.places?.[0], d.district, d.state].filter(Boolean).join(", "), district: d.district || "" });
          // Fill the city from the pincode, unless the customer typed their own.
          if (d.district) {
            setForm((f) => {
              if (f.city && !cityAuto.current) return f;
              cityAuto.current = true;
              return { ...f, city: d.district };
            });
            setErrors((e) => (e.city ? { ...e, city: undefined } : e));
          }
        } else setPin({ code, status: "unknown" });
      })
      .catch(() => live && setPin({ code, status: "unknown" }));
    return () => {
      live = false;
    };
  }, [form.pincode]);
  const pinNow = pin?.code === form.pincode ? pin : null;

  function setField(name, value) {
    setForm((f) => ({ ...f, [name]: value }));
    if (name === "city") cityAuto.current = false;
    if (errors[name]) setErrors((e) => ({ ...e, [name]: undefined }));
  }

  function validate() {
    const found = addressErrors(tidyAddress(form), form.phone);
    if (!form.name.trim()) found.name = "Enter your name.";
    if (!/^[6-9]\d{9}$/.test(form.phone)) found.phone = "Enter a valid 10-digit mobile number.";
    if (!/^[1-9]\d{5}$/.test(form.pincode)) found.pincode = "Enter a valid 6-digit pincode.";
    else if (!estimateDelivery(form.pincode)) found.pincode = "Sorry — we deliver within Bihar only for now.";
    else if (pinNow?.status === "bad") found.pincode = pinNow.text;
    // In the order the boxes appear, so the first one gets the focus.
    const next = {};
    for (const k of FIELD_ORDER) if (found[k]) next[k] = found[k];
    setErrors(next);
    const firstBad = Object.keys(next)[0];
    if (firstBad) {
      // The pay button sits below the form on phones — bring the problem into view.
      const el = document.querySelector(`[data-field="${firstBad}"]`);
      el?.scrollIntoView({ behavior: "smooth", block: "center" });
      el?.querySelector("input, textarea")?.focus({ preventScroll: true });
    }
    return !firstBad;
  }

  function finish(order) {
    rememberOrder(order);
    clearCart();
    setPending(null);
    setPlaced(order);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function openRazorpay({ order, razorpay }) {
    setBusy("opening");
    const ok = await loadRazorpay();
    if (!ok) {
      setBusy("");
      setPending({ order, razorpay, error: "Couldn't load the payment window. Check your internet and try again." });
      return;
    }

    let failure = "";
    const rzp = new window.Razorpay({
      key: razorpay.keyId,
      order_id: razorpay.orderId,
      amount: razorpay.amount,
      currency: razorpay.currency,
      name: shop.shortName,
      description: `Order ${order.id}`,
      image: `${window.location.origin}/apple-icon.png`,
      prefill: { name: order.customer.name, contact: `+91${order.customer.phone}` },
      notes: { orderId: order.id },
      theme: { color: "#3D5A1C" },
      handler: async (response) => {
        setBusy("verifying");
        const { ok: verified, data } = await postJson("/api/checkout/verify", { orderId: order.id, ...response });
        setBusy("");
        if (verified && data.order) {
          finish(data.order);
        } else {
          // Money has moved but our check failed (network, etc.). The
          // Razorpay webhook will still mark the order paid on our side.
          finish({ ...order, paymentStatus: "paid", razorpayPaymentId: response.razorpay_payment_id, verifyPending: true });
        }
      },
      modal: {
        ondismiss: () => {
          setBusy("");
          setPending({ order, razorpay, error: failure || "The payment window was closed before paying." });
        },
      },
    });
    rzp.on("payment.failed", (resp) => {
      failure = resp?.error?.description || "The payment didn't go through.";
    });
    setPending({ order, razorpay, error: "" });
    rzp.open();
    setBusy("");
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setFormError("");
    if (!validate()) return;

    setBusy("placing");
    const { ok, data } = await postJson("/api/checkout", {
      items: items.map((i) => ({ slug: i.slug, boxes: i.boxes || 1, qty: i.qty })),
      customer: form,
      gift: tidyGift(gift) ? { on: true, message: gift.message } : null,
      payment: method,
    });
    if (!ok) {
      setBusy("");
      if (data.needLogin) {
        setMe(null);
        return;
      }
      if (data.fieldErrors) setErrors(data.fieldErrors);
      setFormError(data.error || "Something went wrong. Please try again.");
      return;
    }
    await openRazorpay(data);
  }

  // ---- Order placed ---------------------------------------------------------
  if (placed) {
    return <OrderPlaced order={placed} whatsapp={whatsapp} />;
  }

  // ---- Empty cart -------------------------------------------------------------
  if (hydrated && items.length === 0 && !pending) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center sm:px-6">
        <h1 className="font-display text-4xl text-leaf">कार्ट खाली है</h1>
        <p className="mt-3 text-[15px] text-ink/70">Add a box of peda from the menu to check out.</p>
        <Link href="/menu" className="mt-7 inline-block rounded-md bg-leaf px-6 py-3 text-[15px] font-semibold text-cream hover:bg-leaf-dark">
          Browse the menu
        </Link>
      </div>
    );
  }

  // ---- Not signed in: Login / Sign up first (Flipkart-style) ---------------
  if (!meLoaded || !me) {
    return (
      <div className="mx-auto max-w-6xl px-4 pb-24 pt-10 sm:px-6">
        <Steps current={1} />
        <div className="mt-8 grid items-start gap-10 lg:grid-cols-[1fr_24rem] lg:gap-14">
          {meLoaded ? (
            <LoginForm embedded next="/checkout" whatsappNumber={whatsapp.number} />
          ) : (
            <div className="flex h-64 items-center justify-center text-leaf">
              <Spinner large />
            </div>
          )}
          <OrderSummary items={items} pending={null} subtotal={subtotal} deliveryFee={deliveryFee} discount={discount} total={total} retail={retail} />
        </div>
      </div>
    );
  }

  const locked = Boolean(pending) || Boolean(busy);

  return (
    <div className="mx-auto max-w-6xl px-4 pb-24 pt-10 sm:px-6">
      <Steps current={2} />
      <h1 className="mt-6 font-display text-4xl text-leaf sm:text-5xl">ऑर्डर पूरा करें</h1>

      <div className="mt-10 grid items-start gap-10 lg:grid-cols-[1fr_24rem] lg:gap-14">
        <form onSubmit={handleSubmit} noValidate className="space-y-10">
          {/* 1 — Address */}
          <section>
            <SectionTitle n="1" title="कहाँ भेजें?" sub="Delivery address" />
            <fieldset disabled={locked} className="mt-5 grid gap-5 sm:grid-cols-2">
              <Field name="name" label="Full name" error={errors.name}>
                <input
                  value={form.name}
                  onChange={(e) => setField("name", e.target.value)}
                  autoComplete="name"
                  className={inputClass(errors.name)}
                />
              </Field>
              <Field name="phone" label="Mobile number" error={errors.phone} hint="For delivery updates">
                <div className={`flex items-stretch overflow-hidden ${inputClass(errors.phone, true)}`}>
                  <span className="flex items-center border-r border-leaf/20 bg-cream-dark/50 px-3 text-[15px] text-ink/60">+91</span>
                  <input
                    value={form.phone}
                    onChange={(e) => setField("phone", e.target.value.replace(/\D/g, "").slice(0, 10))}
                    inputMode="numeric"
                    autoComplete="tel-national"
                    className="w-full bg-transparent px-3 py-3 text-[15px] outline-none"
                  />
                </div>
              </Field>
              <Field
                name="pincode"
                label="Pincode"
                error={errors.pincode}
                below={
                  !errors.pincode && (
                    <span className="mt-1.5 block text-sm">
                      {estimate && pinNow?.status === "bad" && <span className="font-semibold text-mustard">✕ {pinNow.text}</span>}
                      {estimate && pinNow?.status === "checking" && <span className="text-ink/55">Pincode check ho raha hai…</span>}
                      {estimate && pinNow?.status !== "bad" && pinNow?.status !== "checking" && (
                        <span className="text-leaf">
                          {pinNow?.status === "ok" && <span className="block text-xs font-semibold">✓ {pinNow.text}</span>}
                          <span className="font-semibold">{estimate.days}</span>
                          <span className="text-ink/60"> · {estimate.zone}</span>
                        </span>
                      )}
                      {form.pincode.length === 6 && !estimate && <span className="font-semibold text-mustard">We deliver within Bihar only.</span>}
                    </span>
                  )
                }
              >
                <input
                  value={form.pincode}
                  onChange={(e) => setField("pincode", e.target.value.replace(/\D/g, "").slice(0, 6))}
                  inputMode="numeric"
                  autoComplete="postal-code"
                  placeholder="6 ank, jaise 802301"
                  className={inputClass(errors.pincode)}
                />
              </Field>
              <Field name="city" label="Sheher / zila" error={errors.city} hint={pinNow?.district && form.city === pinNow.district ? "Pincode se bhara" : ""}>
                <input
                  value={form.city}
                  onChange={(e) => setField("city", e.target.value)}
                  autoComplete="address-level2"
                  placeholder="Jaise Arrah, Bhojpur"
                  className={inputClass(errors.city)}
                />
              </Field>
              <Field name="house" label="Makaan no., building, gali" error={errors.house} full>
                <input
                  value={form.house}
                  onChange={(e) => setField("house", e.target.value)}
                  autoComplete="address-line1"
                  placeholder="Jaise: Makaan 12, Shiv Gali"
                  className={inputClass(errors.house)}
                />
              </Field>
              <Field name="area" label="Mohalla, area, colony" error={errors.area} full>
                <input
                  value={form.area}
                  onChange={(e) => setField("area", e.target.value)}
                  autoComplete="address-line2"
                  placeholder="Jaise: Nawada, thana ke bagal wali gali"
                  className={inputClass(errors.area)}
                />
              </Field>
              <Field name="landmark" label={<>Landmark <Optional /></>} error={errors.landmark}>
                <input
                  value={form.landmark}
                  onChange={(e) => setField("landmark", e.target.value)}
                  autoComplete="off"
                  placeholder="Jaise: Shiv Mandir ke paas"
                  className={inputClass(errors.landmark)}
                />
              </Field>
              <Field name="state" label="State">
                <input value={STATE} readOnly tabIndex={-1} aria-readonly="true" className={`${inputClass(false)} cursor-not-allowed text-ink/60`} />
              </Field>
              <Field name="altPhone" label={<>Doosra mobile number <Optional /></>} error={errors.altPhone} hint="Pehla na lage to">
                <div className={`flex items-stretch overflow-hidden ${inputClass(errors.altPhone, true)}`}>
                  <span className="flex items-center border-r border-leaf/20 bg-cream-dark/50 px-3 text-[15px] text-ink/60">+91</span>
                  <input
                    value={form.altPhone}
                    onChange={(e) => setField("altPhone", e.target.value.replace(/\D/g, "").slice(0, 10))}
                    inputMode="numeric"
                    autoComplete="off"
                    className="w-full bg-transparent px-3 py-3 text-[15px] outline-none"
                  />
                </div>
              </Field>
              <div className="sm:col-span-2">
                <p className="text-sm font-medium text-ink/80">Pata kahan ka hai?</p>
                <div role="radiogroup" aria-label="Address type" className="mt-2 flex flex-wrap gap-2">
                  {[
                    ["home", "Ghar", "Kisi bhi samay delivery"],
                    ["work", "Office / dukaan", "Kaam ke samay delivery"],
                  ].map(([value, title, note]) => (
                    <label
                      key={value}
                      className={`flex cursor-pointer items-center gap-2 rounded-full border-2 px-4 py-2 text-sm transition ${
                        form.addressType === value ? "border-leaf bg-leaf/5 font-semibold text-leaf" : "border-leaf/20 text-ink/70 hover:border-leaf/50"
                      }`}
                    >
                      <input
                        type="radio"
                        name="addressType"
                        value={value}
                        checked={form.addressType === value}
                        onChange={() => setField("addressType", value)}
                        className="sr-only"
                      />
                      {title}
                      <span className="hidden text-xs font-normal text-ink/50 sm:inline">· {note}</span>
                    </label>
                  ))}
                </div>
              </div>
              {form.addressType === "work" && (
                <Field name="workName" label={<>Office / dukaan ka naam <Optional /></>} error={errors.workName} full>
                  <input
                    value={form.workName}
                    onChange={(e) => setField("workName", e.target.value)}
                    autoComplete="organization"
                    placeholder="Jaise: Sharma Medical Hall"
                    className={inputClass(errors.workName)}
                  />
                </Field>
              )}
              <div className={`rounded-xl border-2 p-4 transition-colors sm:col-span-2 ${gift.on ? "border-haldi bg-butter/50" : "border-dashed border-leaf/25"}`}>
                <label className="flex cursor-pointer items-start gap-3">
                  <input
                    type="checkbox"
                    checked={gift.on}
                    onChange={(e) => setGift((g) => ({ ...g, on: e.target.checked }))}
                    className="mt-0.5 h-5 w-5 shrink-0 accent-leaf"
                  />
                  <span>
                    <span className="block text-[15px] font-bold text-leaf-dark">🎁 Ye gift hai</span>
                    <span className="block text-xs text-ink/60">Parcel mein bill ya price nahi daalenge. Aapka sandesh card par likh kar bhejenge.</span>
                  </span>
                </label>
                {gift.on && (
                  <div className="mt-3">
                    <label htmlFor="giftMessage" className="text-sm font-semibold text-ink/80">
                      Card par sandesh <Optional />
                    </label>
                    <textarea
                      id="giftMessage"
                      value={gift.message}
                      onChange={(e) => setGift((g) => ({ ...g, message: e.target.value.slice(0, GIFT_MESSAGE_MAX) }))}
                      rows={3}
                      placeholder="Jaise: Happy Diwali Mummy-Papa! Pyaar se, Rahul"
                      className="mt-1.5 w-full resize-none rounded-md border border-leaf/25 bg-white/70 px-3 py-2.5 text-[15px] outline-none focus:border-leaf focus:ring-2 focus:ring-leaf/20"
                    />
                    <p className="text-right text-xs text-ink/45">
                      {gift.message.length}/{GIFT_MESSAGE_MAX}
                    </p>
                  </div>
                )}
              </div>
              {me && (
                <p className="rounded-md border border-leaf/20 bg-cream-dark/40 px-4 py-3 text-sm text-ink/75 sm:col-span-2">
                  ✓ Logged in as <span className="font-semibold text-leaf">{me.name}</span> (+91 {me.phone}). Ye order aapke account mein judega.{" "}
                  <Link href="/account" className="font-semibold text-leaf underline underline-offset-4">Mere orders</Link>
                </p>
              )}
            </fieldset>
          </section>

          {/* 2 — Payment */}
          <section>
            <SectionTitle n="2" title="पेमेंट कैसे करेंगे?" sub="Payment method" />
            <fieldset disabled={locked} className="mt-5 space-y-3">
              <PayOption
                checked
                disabled={!payments.online}
                onSelect={() => {}}
                title="Pay online"
                badge={payments.online ? (offOnline > 0 ? <OffBadge>{offLabel}</OffBadge> : "Instant confirmation") : "Not available right now"}
                body={
                  <>
                    {payments.online && offOnline > 0 && (
                      <p className="mb-3 flex flex-wrap items-baseline gap-x-2 text-[15px]">
                        <s className="text-ink/45">{formatRupees(full)}</s>
                        <span className="text-lg font-bold text-leaf">{formatRupees(total)}</span>
                        <span className="text-sm font-semibold text-leaf">· aap {formatRupees(full - total)} bachayenge</span>
                      </p>
                    )}
                    <PaymentLogos />
                    <p className="mt-2.5 text-xs text-ink/55">
                      UPI, debit/credit card, netbanking or wallet — secured by Razorpay.
                    </p>
                  </>
                }
              />
              <p className="text-xs text-ink/55">Cash on delivery available nahi hai.</p>
            </fieldset>
          </section>

          {/* Pay / place */}
          {pending ? (
            <PaymentIncomplete
              pending={pending}
              busy={busy}
              onRetry={() => openRazorpay(pending)}
              onEdit={() => setPending(null)}
            />
          ) : (
            <div>
              <div className="mb-4">
                <KgLimitNote kg={kg} retail={retail} />
              </div>
              {!payments.online && (
                <p className="mb-4 rounded-md border border-mustard/40 bg-mustard/5 px-4 py-3 text-sm text-mustard">
                  Online payment abhi nahi chal raha, isliye order nahi ho sakta. Kripya dukaan ko call kariye.
                </p>
              )}
              {formError && (
                <p className="mb-4 rounded-md border border-mustard/40 bg-mustard/5 px-4 py-3 text-sm text-mustard">{formError}</p>
              )}
              <button
                type="submit"
                disabled={Boolean(busy) || !hydrated || !payments.online || overKg}
                className="flex w-full items-center justify-center gap-2 rounded-md bg-leaf px-6 py-4 text-base font-semibold text-cream btn-3d disabled:opacity-70"
              >
                {busy ? (
                  <>
                    <Spinner /> {busy === "placing" ? "Placing your order…" : "Opening payment…"}
                  </>
                ) : (
                  <>
                    Pay {total < full && <s className="font-normal opacity-60">{formatRupees(full)}</s>} {formatRupees(total)} securely →
                  </>
                )}
              </button>
              <p className="mt-3 flex items-center justify-center gap-1.5 text-xs text-ink/55">
                <LockIcon />
                Payment happens on Razorpay&apos;s secure page. We never see your card or UPI PIN.
              </p>
            </div>
          )}
        </form>

        <OrderSummary items={items} pending={pending} subtotal={subtotal} deliveryFee={deliveryFee} discount={discount} total={total} retail={retail} />
      </div>

      {busy === "verifying" && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/60 px-6 backdrop-blur-sm">
          <div className="max-w-sm rounded-md bg-cream p-8 text-center shadow-xl">
            <Spinner large />
            <p className="mt-4 font-display text-2xl text-leaf">पेमेंट कन्फर्म हो रहा है</p>
            <p className="mt-2 text-sm text-ink/70">Please don&apos;t close or refresh this page.</p>
          </div>
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------

function Steps({ current }) {
  const steps = ["Cart", "Login", "Address & payment", "Done"];
  return (
    <ol className="flex items-center gap-2 text-xs font-semibold sm:text-sm">
      {steps.map((label, i) => (
        <li key={label} className="flex items-center gap-2">
          {i > 0 && <span className="h-px w-5 bg-gold sm:w-10" aria-hidden="true" />}
          <span
            className={`flex h-6 w-6 items-center justify-center rounded-full text-[11px] ${
              i < current ? "bg-leaf text-cream" : i === current ? "bg-olive text-cream" : "border border-ink/25 text-ink/45"
            }`}
          >
            {i < current ? "✓" : i + 1}
          </span>
          <span className={i === current ? "text-leaf" : "text-ink/55"}>{label}</span>
        </li>
      ))}
    </ol>
  );
}

function SectionTitle({ n, title, sub }) {
  return (
    <div className="flex items-baseline gap-3 border-b border-gold/50 pb-3">
      <span className="font-display text-2xl text-gold">{n}</span>
      <h2 className="font-display text-2xl text-leaf">{title}</h2>
      <span className="ml-auto text-xs font-medium uppercase tracking-wider text-ink/45">{sub}</span>
    </div>
  );
}

function inputClass(error, wrapper = false) {
  const base = `w-full rounded-md border bg-cream ${error ? "border-mustard" : "border-leaf/25"} focus-within:border-leaf`;
  return wrapper ? base : `${base} px-4 py-3 text-[15px] outline-none focus:border-leaf disabled:opacity-60`;
}

function Optional() {
  return <span className="font-normal text-ink/45">(optional)</span>;
}

function Field({ name, label, error, hint, full, below, children }) {
  return (
    <label data-field={name} className={`block ${full ? "sm:col-span-2" : ""}`}>
      <span className="flex items-baseline justify-between text-sm font-medium text-ink/80">
        {label}
        {hint && <span className="text-xs font-normal text-ink/45">{hint}</span>}
      </span>
      <div className="mt-1.5">{children}</div>
      {error && <span className="mt-1.5 block text-sm text-mustard">{error}</span>}
      {below}
    </label>
  );
}

function PayOption({ checked, disabled, onSelect, title, badge, body }) {
  return (
    <label
      className={`relative flex cursor-pointer gap-4 rounded-md border-2 p-5 transition-colors ${
        disabled
          ? "cursor-not-allowed border-ink/10 opacity-55"
          : checked
            ? "border-leaf bg-cream shadow-[0_8px_24px_rgba(58,42,28,0.10)]"
            : "border-leaf/15 hover:border-leaf/40"
      }`}
    >
      <input type="radio" name="payment" checked={checked} disabled={disabled} onChange={onSelect} className="peer sr-only" />
      <span
        aria-hidden="true"
        className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 ${
          checked ? "border-leaf" : "border-ink/30"
        } peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-mustard`}
      >
        {checked && <span className="h-2.5 w-2.5 rounded-full bg-leaf" />}
      </span>
      <span className="flex-1">
        <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className="text-[16px] font-semibold text-ink">{title}</span>
          {badge && (
            <span className={`text-xs font-semibold ${disabled ? "text-ink/50" : "text-mustard"}`}>{badge}</span>
          )}
        </span>
        <span className="mt-2.5 block">{body}</span>
      </span>
    </label>
  );
}

function PaymentIncomplete({ pending, busy, onRetry, onEdit }) {
  return (
    <div className="rounded-md border-2 border-mustard/50 bg-mustard/5 p-6">
      <p className="font-display text-2xl text-leaf">पेमेंट पूरा नहीं हुआ</p>
      <p className="mt-1.5 text-sm text-ink/75">
        {pending.error || "Complete the payment in the Razorpay window."} No money has been taken for order{" "}
        <span className="font-mono font-semibold">{pending.order.id}</span> yet.
      </p>
      <p className="mt-1 text-xs text-ink/55">If money was deducted, don&apos;t pay again — it will show as paid within a few minutes.</p>
      <div className="mt-5 flex flex-wrap gap-3">
        <button
          type="button"
          onClick={onRetry}
          disabled={Boolean(busy)}
          className="flex items-center gap-2 rounded-md bg-leaf px-5 py-3 text-[15px] font-semibold text-cream hover:bg-leaf-dark disabled:opacity-60"
        >
          {busy === "opening" && <Spinner />} Try paying again · {formatRupees(pending.order.total)}
        </button>
      </div>
      <button type="button" onClick={onEdit} disabled={Boolean(busy)} className="mt-4 text-sm text-ink/60 underline underline-offset-4 hover:text-leaf">
        Change address or cart
      </button>
    </div>
  );
}

function OffBadge({ children }) {
  return <span className="rounded-full bg-leaf px-2.5 py-0.5 text-[11px] font-bold text-cream">{children}</span>;
}

function OrderSummary({ items, pending, subtotal, deliveryFee, discount, total, retail }) {
  // Once an order exists, show the server's priced copy — that's what is charged.
  const o = pending?.order;
  const lines = o ? o.items : items;
  const sub = o ? o.subtotal : subtotal;
  const fee = o ? o.deliveryFee : deliveryFee;
  const tot = o ? o.total : total;
  const off = o ? o.discount || 0 : discount;
  const saved = off;
  const toFree = retail.freeShippingAbove - sub;

  return (
    <aside className="h-fit rounded-md bg-cream shadow-[0_10px_30px_rgba(58,42,28,0.12)] ring-1 ring-gold/30 lg:sticky lg:top-24">
      <div className="border-b border-dashed border-gold/60 p-6">
        <h2 className="font-display text-xl text-leaf">आपका ऑर्डर</h2>
        <ul className="mt-5 space-y-4">
          {lines.map((item) => (
            <li key={`${item.slug}:${item.boxes || 1}`} className="flex items-center gap-3">
              <span className="relative shrink-0">
                <Image src={item.image} alt="" width={112} height={112} className="h-14 w-14 rounded-sm object-cover" />
                <span className="absolute -right-2 -top-2 flex h-5 min-w-5 items-center justify-center rounded-full bg-leaf px-1 text-[11px] font-semibold text-cream">
                  {item.qty}
                </span>
              </span>
              <span className="flex-1 text-sm">
                <span className="block font-semibold text-ink">{item.name}</span>
                <span className="text-ink/55">{item.weight}</span>
              </span>
              <span className="text-sm font-semibold">{formatRupees(item.price * item.qty)}</span>
            </li>
          ))}
        </ul>
        {!o && (
          <Link href="/cart" className="mt-4 inline-block text-xs font-semibold text-leaf underline decoration-gold underline-offset-4">
            Edit cart
          </Link>
        )}
      </div>
      <dl className="space-y-2 p-6 text-[15px]">
        <div className="flex justify-between">
          <dt className="text-ink/65">Subtotal</dt>
          <dd>{formatRupees(sub)}</dd>
        </div>
        <div className="flex justify-between">
          <dt className="text-ink/65">Delivery</dt>
          <dd>{fee === 0 ? <span className="font-semibold text-leaf">Free</span> : formatRupees(fee)}</dd>
        </div>
        {fee > 0 && toFree > 0 && (
          <p className="text-xs text-ink/55">Add {formatRupees(toFree)} more for free delivery.</p>
        )}
        {off > 0 && (
          <div className="flex justify-between font-semibold text-leaf">
            <dt>Discount ({onlineDiscountLabel(retail)})</dt>
            <dd>− {formatRupees(off)}</dd>
          </div>
        )}
        <div className="flex items-baseline justify-between border-t border-gold/40 pt-3">
          <dt className="font-semibold text-leaf">Total</dt>
          <dd className="text-right">
            {saved > 0 && <s className="mr-2 text-base text-ink/45">{formatRupees(tot + saved)}</s>}
            <span className="font-display text-3xl text-leaf">{formatRupees(tot)}</span>
          </dd>
        </div>
        {saved > 0 && (
          <p className="rounded-md bg-leaf/10 px-3 py-2 text-center text-sm font-semibold text-leaf">🎉 Aap {formatRupees(saved)} bacha rahe hain</p>
        )}
      </dl>
      <ul className="space-y-1.5 border-t border-gold/30 bg-cream-dark/40 px-6 py-4 text-xs text-ink/65">
        <li>✦ Packed fresh the day it ships</li>
        <li>✦ Invoice with every order</li>
        <li>✦ Questions? WhatsApp the shop any time</li>
      </ul>
    </aside>
  );
}

function OrderPlaced({ order, whatsapp }) {
  const paid = order.paymentStatus === "paid";
  const estimate = estimateDelivery(order.customer?.pincode || "");
  return (
    <div className="mx-auto max-w-3xl px-4 pb-24 pt-10 sm:px-6">
      <Confetti />
      <Steps current={3} />

      <div className="mt-10 text-center">
        <span className="op-check mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-leaf text-cream shadow-[0_0_0_8px_var(--cream-dark)]">
          <svg width="38" height="38" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M5 12.5l4.5 4.5L19 7.5" />
          </svg>
        </span>
        <h1 className="mt-6 font-display text-4xl text-leaf sm:text-5xl">ऑर्डर हो गया!</h1>
        <p className="op-thanks mt-3 font-display text-2xl font-black text-leaf-dark">
          Dhanyavaad{order.customer?.name ? `, ${order.customer.name.split(" ")[0]}` : ""}! Aapke pede jaldi pahunchenge 🙏
        </p>
        <p className="mt-2 text-[15px] text-ink/65">Your peda is in good hands.</p>

        <div className="mx-auto mt-8 max-w-md rounded-md border-2 border-dashed border-gold bg-cream px-6 py-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-ink/50">Order ID</p>
          <p className="mt-1 font-display text-3xl tracking-wide text-leaf">{order.id}</p>
          <p className="mt-3 text-sm">
            {paid ? (
              <span className="font-semibold text-leaf">
                ✓ {formatRupees(order.total)} paid online
                {order.discount > 0 && <span className="block text-xs font-normal">Online payment par {formatRupees(order.discount)} bachaye 🎉</span>}
              </span>
            ) : (
              <span className="font-semibold text-mustard">{formatRupees(order.total)} to pay in cash on delivery</span>
            )}
          </p>
          {order.razorpayPaymentId && (
            <p className="mt-1 font-mono text-xs text-ink/50">Payment ID {order.razorpayPaymentId}</p>
          )}
          {order.verifyPending && (
            <p className="mt-2 text-xs text-ink/60">Your payment went through — it may take a few minutes to show as confirmed.</p>
          )}
        </div>
      </div>

      <PushOptIn className="mx-auto mt-10 max-w-xl" />

      <ol className="mx-auto mt-12 grid max-w-2xl gap-6 sm:grid-cols-3">
        {[
          { t: "आज पैकिंग", d: "Packed fresh at the shop" },
          { t: "कूरियर", d: "Handed to the courier" },
          { t: "डिलीवरी", d: estimate ? `${estimate.days} · ${estimate.zone}` : "To your door" },
        ].map((s, i) => (
          <li key={s.t} className="flex gap-3 sm:block sm:text-center">
            <span className="font-display text-3xl leading-none text-gold">{i + 1}</span>
            <span>
              <span className="block font-display text-lg text-leaf sm:mt-2">{s.t}</span>
              <span className="text-sm text-ink/65">{s.d}</span>
            </span>
          </li>
        ))}
      </ol>

      <div className="mt-12 flex flex-wrap justify-center gap-3">
        <Link
          href={`/track-order?id=${order.id}`}
          className="rounded-md bg-leaf px-6 py-3 text-[15px] font-semibold text-cream hover:bg-leaf-dark"
        >
          Track this order
        </Link>
        <a
          href={retailOrderWhatsappLink(order, whatsapp)}
          target="_blank"
          rel="noreferrer"
          className="rounded-md border-2 border-leaf px-6 py-3 text-[15px] font-semibold text-leaf hover:bg-leaf hover:text-cream"
        >
          Share on WhatsApp
        </a>
        <Link href="/account" className="rounded-md border-2 border-leaf px-6 py-3 text-[15px] font-semibold text-leaf hover:bg-leaf hover:text-cream">
          Mere orders
        </Link>
        <Link href="/menu" className="px-2 py-3 text-[15px] font-semibold text-leaf underline decoration-gold decoration-2 underline-offset-4">
          Continue shopping
        </Link>
      </div>

      <div className="mt-16">
        <InvoicePreview order={order} />
      </div>
    </div>
  );
}

function Spinner({ large }) {
  const size = large ? 36 : 18;
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" className="mx-auto animate-spin" aria-hidden="true">
      <circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" strokeOpacity=".25" strokeWidth="3" />
      <path d="M21 12a9 9 0 0 0-9-9" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

function LockIcon() {
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <rect x="5" y="11" width="14" height="10" rx="2" />
      <path d="M8 11V8a4 4 0 0 1 8 0v3" />
    </svg>
  );
}
