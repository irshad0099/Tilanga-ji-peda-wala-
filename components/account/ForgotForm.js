"use client";

import { useState } from "react";
import Link from "next/link";

// Step 1 of a self-service reset: ask for the account's email, send a link.
export default function ForgotForm({ whatsappNumber }) {
  const [email, setEmail] = useState("");
  const [state, setState] = useState({ busy: false, sent: false, error: "", unavailable: false, notFound: false });

  async function submit(e) {
    e.preventDefault();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return setState((s) => ({ ...s, error: "Sahi email daaliye." }));
    setState({ busy: true, sent: false, error: "", unavailable: false, notFound: false });
    const res = await fetch("/api/account/forgot", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email }),
    }).catch(() => null);
    const data = res ? await res.json().catch(() => ({})) : {};
    if (res?.ok) setState({ busy: false, sent: true, error: "", unavailable: false, notFound: false });
    else
      setState({
        busy: false,
        sent: false,
        error: data.error || "Kuch gadbad hui. Dobara kariye.",
        unavailable: Boolean(data.unavailable),
        notFound: res?.status === 404 && /koi account nahi/.test(data.error || ""),
      });
  }

  const wa = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent("Namaste, main Tilangaji website ka password bhool gaya hoon. Mera mobile number: __________")}`;

  return (
    <div className="mx-auto max-w-md px-4 py-14 sm:px-6">
      <div className="rounded-2xl border border-gold/40 bg-cream-dark/30 p-7 sm:p-8">
        <h1 className="text-center font-display text-3xl text-leaf">Password bhool gaye?</h1>
        {state.sent ? (
          <div className="mt-5 space-y-3 text-center text-[15px] text-ink/75">
            <p className="text-4xl">📧</p>
            <p>
              <span className="font-semibold text-leaf">{email}</span> par <b>naya password banane ka link</b> bhej diya hai.
            </p>
            <p className="text-sm text-ink/60">Inbox ke saath <b>Spam / Promotions</b> folder bhi dekhiye. Link 30 minute tak chalega.</p>
            <Link href="/login" className="mt-3 inline-block font-semibold text-leaf underline underline-offset-4">Login par wapas</Link>
          </div>
        ) : (
          <>
            <p className="mt-2 text-center text-sm text-ink/65">Account wala email daaliye. Hum naya password banane ka link bhejenge.</p>
            <form onSubmit={submit} noValidate className="mt-6 space-y-4">
              <input
                type="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value.trim());
                  if (state.error) setState((s) => ({ ...s, error: "" }));
                }}
                autoComplete="email"
                placeholder="aapka@gmail.com"
                className={`w-full rounded-lg border bg-cream px-4 py-3 text-[15px] outline-none focus:border-leaf ${state.error ? "border-mustard" : "border-leaf/30"}`}
              />
              {state.error && (
                <p className="text-sm font-semibold text-mustard">
                  {state.error}
                  {state.notFound && (
                    <>
                      {" "}
                      <Link href="/login?mode=signup" className="text-leaf underline underline-offset-4">Naya account banaiye</Link>
                    </>
                  )}
                </p>
              )}
              <button disabled={state.busy} className="w-full rounded-lg bg-leaf py-3.5 text-[15px] font-bold text-cream btn-3d hover:bg-leaf-dark disabled:opacity-70">
                {state.busy ? "Bhej rahe hain…" : "Reset link bhejiye"}
              </button>
            </form>
            <p className="mt-5 text-center text-sm text-ink/60">
              Account mein email nahi daala tha?{" "}
              <a href={wa} target="_blank" rel="noreferrer" className="font-semibold text-leaf underline underline-offset-4">Dukaan ko WhatsApp kariye</a>
            </p>
            <p className="mt-2 text-center text-sm">
              <Link href="/login" className="text-ink/55 hover:text-leaf">← Login par wapas</Link>
            </p>
          </>
        )}
      </div>
    </div>
  );
}
