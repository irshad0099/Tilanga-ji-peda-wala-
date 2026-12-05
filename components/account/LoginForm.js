"use client";

import { useState } from "react";
import Link from "next/link";

const inputCls = (bad) =>
  `w-full rounded-lg border bg-cream px-4 py-3 text-[15px] outline-none focus:border-leaf ${bad ? "border-mustard" : "border-leaf/30"}`;

// Mobile number + password. Accounts are also made automatically at
// checkout, so most customers only ever use "Log in".
export default function LoginForm({ next, initialMode, whatsappNumber }) {
  const [mode, setMode] = useState(initialMode);
  const [f, setF] = useState({ name: "", phone: "", password: "" });
  const [error, setError] = useState({ field: "", message: "" });
  const [busy, setBusy] = useState(false);

  const set = (k, v) => {
    setF((x) => ({ ...x, [k]: v }));
    if (error.message) setError({ field: "", message: "" });
  };

  async function submit(e) {
    e.preventDefault();
    if (mode === "signup" && !f.name.trim()) return setError({ field: "name", message: "Apna naam daaliye." });
    if (!/^[6-9]\d{9}$/.test(f.phone)) return setError({ field: "phone", message: "10 ank ka sahi mobile number daaliye." });
    if (f.password.length < 6) return setError({ field: "password", message: "Password kam se kam 6 akshar ka hai." });
    setBusy(true);
    const res = await fetch(`/api/account/${mode === "signup" ? "signup" : "login"}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(mode === "signup" ? f : { phone: f.phone, password: f.password }),
    }).catch(() => null);
    const data = res ? await res.json().catch(() => ({})) : {};
    if (res?.ok) {
      // Full navigation so the header and every server page see the new cookie.
      window.location.assign(next);
      return;
    }
    setBusy(false);
    setError({ field: data.field || "", message: data.error || "Kuch gadbad hui. Dobara kariye." });
  }

  const forgot = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(
    `Namaste, main Tilangaji website ka password bhool gaya hoon. Mera mobile number: ${f.phone || "__________"}`
  )}`;

  return (
    <div className="mx-auto max-w-md px-4 py-14 sm:px-6">
      <div className="rounded-2xl border border-gold/40 bg-cream-dark/30 p-7 sm:p-8">
        <div className="flex justify-center gap-2">
          {[
            ["login", "Log in"],
            ["signup", "Sign up"],
          ].map(([m, label]) => (
            <button
              key={m}
              type="button"
              onClick={() => {
                setMode(m);
                setError({ field: "", message: "" });
              }}
              className={`rounded-full px-4 py-1.5 text-sm font-semibold ${mode === m ? "bg-leaf text-cream" : "text-leaf"}`}
            >
              {label}
            </button>
          ))}
        </div>

        <h1 className="mt-6 text-center font-display text-3xl text-leaf">
          {mode === "login" ? "Apne orders dekhein" : "Naya account banaiye"}
        </h1>
        <p className="mt-2 text-center text-sm text-ink/65">
          {mode === "login"
            ? "Wahi mobile number aur password jo order karte waqt banaya tha."
            : "Order karte waqt bhi account apne aap ban jaata hai."}
        </p>

        <form onSubmit={submit} noValidate className="mt-6 space-y-4">
          {mode === "signup" && (
            <input
              value={f.name}
              onChange={(e) => set("name", e.target.value)}
              autoComplete="name"
              placeholder="Poora naam"
              className={inputCls(error.field === "name")}
            />
          )}
          <div className={`flex items-stretch overflow-hidden rounded-lg border bg-cream focus-within:border-leaf ${error.field === "phone" ? "border-mustard" : "border-leaf/30"}`}>
            <span className="flex items-center border-r border-leaf/20 bg-cream-dark/50 px-3 text-[15px] text-ink/60">+91</span>
            <input
              value={f.phone}
              onChange={(e) => set("phone", e.target.value.replace(/\D/g, "").slice(0, 10))}
              inputMode="numeric"
              autoComplete="tel-national"
              placeholder="Mobile number"
              className="w-full bg-transparent px-3 py-3 text-[15px] outline-none"
            />
          </div>
          <input
            type="password"
            value={f.password}
            onChange={(e) => set("password", e.target.value)}
            autoComplete={mode === "login" ? "current-password" : "new-password"}
            placeholder={mode === "login" ? "Password" : "Password banaiye (kam se kam 6 akshar)"}
            className={inputCls(error.field === "password")}
          />
          {error.message && <p className="text-sm font-semibold text-mustard">{error.message}</p>}
          <button
            type="submit"
            disabled={busy}
            className="w-full rounded-lg bg-leaf py-3 text-[15px] font-semibold text-cream btn-3d hover:bg-leaf-dark disabled:opacity-70"
          >
            {busy ? "Ruko…" : mode === "login" ? "Log in" : "Account banaiye"}
          </button>
        </form>

        {mode === "login" && (
          <p className="mt-4 text-center text-sm text-ink/65">
            Password bhool gaye?{" "}
            <a href={forgot} target="_blank" rel="noreferrer" className="font-semibold text-leaf underline underline-offset-4">
              Dukaan ko WhatsApp kariye
            </a>
          </p>
        )}

        <p className="mt-6 text-center text-sm text-ink/60">
          Sirf order dhoondhna hai?{" "}
          <Link href="/track-order" className="font-semibold text-leaf hover:text-mustard">Order ID se track kariye</Link>
        </p>
      </div>
    </div>
  );
}
