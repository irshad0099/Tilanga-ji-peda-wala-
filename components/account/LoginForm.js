"use client";

import { useState } from "react";
import Link from "next/link";

const inputCls = (bad) =>
  `w-full rounded-lg border bg-cream px-4 py-3 text-[15px] outline-none focus:border-leaf ${bad ? "border-mustard" : "border-leaf/30"}`;

function Field({ label, error, optional, children }) {
  return (
    <label className="block">
      <span className="flex items-baseline justify-between text-sm font-semibold text-ink/80">
        {label}
        {optional && <span className="text-xs font-normal text-ink/45">optional</span>}
      </span>
      <div className="mt-1.5">{children}</div>
      {error && <span className="mt-1 block text-sm text-mustard">{error}</span>}
    </label>
  );
}

const EMPTY = { name: "", phone: "", email: "", address: "", pincode: "", password: "", confirm: "" };

// Log in (mobile + password) or Sign up (full details). Used on /login and,
// embedded, as the first step of checkout for anyone not signed in.
export default function LoginForm({ next, initialMode = "login", whatsappNumber, embedded = false }) {
  const [mode, setMode] = useState(initialMode);
  const [f, setF] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [busy, setBusy] = useState(false);
  const signup = mode === "signup";

  const set = (k, v) => {
    setF((x) => ({ ...x, [k]: v }));
    if (errors[k]) setErrors((e) => ({ ...e, [k]: undefined }));
    if (formError) setFormError("");
  };

  function validate() {
    const e = {};
    if (signup && !f.name.trim()) e.name = "Apna poora naam daaliye.";
    if (!/^[6-9]\d{9}$/.test(f.phone)) e.phone = "10 ank ka sahi mobile number daaliye.";
    if (signup && f.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email)) e.email = "Email sahi nahi lag raha.";
    if (signup && f.address.trim().length < 10) e.address = "Poora pata daaliye — makaan, gali, mohalla, shahar.";
    if (signup && !/^[1-9]\d{5}$/.test(f.pincode)) e.pincode = "6 ank ka sahi pincode daaliye.";
    if (f.password.length < 6) e.password = "Password kam se kam 6 akshar ka rakhiye.";
    if (signup && f.confirm !== f.password) e.confirm = "Dono password ek jaise nahi hain.";
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  async function submit(ev) {
    ev.preventDefault();
    if (!validate()) return;
    setBusy(true);
    const { confirm, ...details } = f;
    const res = await fetch(`/api/account/${signup ? "signup" : "login"}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(signup ? details : { phone: f.phone, password: f.password }),
    }).catch(() => null);
    const data = res ? await res.json().catch(() => ({})) : {};
    if (res?.ok) {
      // Full navigation so the header and every server page see the new cookie.
      window.location.assign(next);
      return;
    }
    setBusy(false);
    if (data.field) setErrors({ [data.field]: data.error });
    else setFormError(data.error || "Kuch gadbad hui. Dobara kariye.");
  }

  const forgot = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(
    `Namaste, main Tilangaji website ka password bhool gaya hoon. Mera mobile number: ${f.phone || "__________"}`
  )}`;

  return (
    <div className={embedded ? "" : "mx-auto max-w-lg px-4 py-12 sm:px-6"}>
      <div className="rounded-2xl border border-gold/40 bg-cream-dark/30 p-6 sm:p-8">
        <div className="grid grid-cols-2 gap-1 rounded-full bg-cream p-1 ring-1 ring-leaf/15">
          {[
            ["login", "Login"],
            ["signup", "Sign up"],
          ].map(([m, label]) => (
            <button
              key={m}
              type="button"
              onClick={() => {
                setMode(m);
                setErrors({});
                setFormError("");
              }}
              className={`rounded-full px-3 py-2 text-sm font-bold transition ${mode === m ? "bg-leaf text-cream shadow" : "text-leaf hover:bg-butter"}`}
            >
              {label}
            </button>
          ))}
        </div>

        <h1 className="mt-6 text-center font-display text-3xl text-leaf">
          {embedded ? (signup ? "Account banaiye, phir order" : "Order karne ke liye login kariye") : signup ? "Naya account banaiye" : "Login kariye"}
        </h1>
        <p className="mt-2 text-center text-sm text-ink/65">
          {signup
            ? "Ek baar details bhariye — har order mein pata apne aap aa jaayega, aur saare orders ek jagah dikhenge."
            : "Mobile number aur password daaliye."}
        </p>

        <form onSubmit={submit} noValidate className="mt-6 space-y-4">
          {signup && (
            <Field label="Poora naam" error={errors.name}>
              <input value={f.name} onChange={(e) => set("name", e.target.value)} autoComplete="name" className={inputCls(errors.name)} />
            </Field>
          )}
          <Field label="Mobile number" error={errors.phone}>
            <div className={`flex items-stretch overflow-hidden rounded-lg border bg-cream focus-within:border-leaf ${errors.phone ? "border-mustard" : "border-leaf/30"}`}>
              <span className="flex items-center border-r border-leaf/20 bg-cream-dark/50 px-3 text-[15px] text-ink/60">+91</span>
              <input
                value={f.phone}
                onChange={(e) => set("phone", e.target.value.replace(/\D/g, "").slice(0, 10))}
                inputMode="numeric"
                autoComplete="tel-national"
                className="w-full bg-transparent px-3 py-3 text-[15px] outline-none"
              />
            </div>
          </Field>
          {signup && (
            <>
              <Field label="Email" optional error={errors.email}>
                <input type="email" value={f.email} onChange={(e) => set("email", e.target.value.trim())} autoComplete="email" className={inputCls(errors.email)} />
              </Field>
              <Field label="Delivery ka pata" error={errors.address}>
                <textarea
                  rows={3}
                  value={f.address}
                  onChange={(e) => set("address", e.target.value)}
                  autoComplete="street-address"
                  placeholder="Makaan no., gali, mohalla, landmark, shahar"
                  className={inputCls(errors.address)}
                />
              </Field>
              <Field label="Pincode" error={errors.pincode}>
                <input
                  value={f.pincode}
                  onChange={(e) => set("pincode", e.target.value.replace(/\D/g, "").slice(0, 6))}
                  inputMode="numeric"
                  autoComplete="postal-code"
                  className={inputCls(errors.pincode)}
                />
              </Field>
            </>
          )}
          <Field label={signup ? "Password banaiye" : "Password"} error={errors.password}>
            <input
              type="password"
              value={f.password}
              onChange={(e) => set("password", e.target.value)}
              autoComplete={signup ? "new-password" : "current-password"}
              placeholder={signup ? "Kam se kam 6 akshar" : ""}
              className={inputCls(errors.password)}
            />
          </Field>
          {signup && (
            <Field label="Password dobara" error={errors.confirm}>
              <input type="password" value={f.confirm} onChange={(e) => set("confirm", e.target.value)} autoComplete="new-password" className={inputCls(errors.confirm)} />
            </Field>
          )}
          {formError && <p className="rounded-md border border-mustard/40 bg-mustard/5 px-4 py-3 text-sm text-mustard">{formError}</p>}
          <button
            type="submit"
            disabled={busy}
            className="w-full rounded-lg bg-leaf py-3.5 text-[15px] font-bold text-cream btn-3d hover:bg-leaf-dark disabled:opacity-70"
          >
            {busy ? "Ruko…" : signup ? "Account banaiye" : "Login"}
          </button>
        </form>

        <p className="mt-5 text-center text-sm text-ink/65">
          {signup ? (
            <>
              Pehle se account hai?{" "}
              <button type="button" onClick={() => setMode("login")} className="font-bold text-leaf underline underline-offset-4">Login kariye</button>
            </>
          ) : (
            <>
              Naye hain?{" "}
              <button type="button" onClick={() => setMode("signup")} className="font-bold text-leaf underline underline-offset-4">Account banaiye</button>
              <span className="mx-2 text-ink/30">·</span>
              <a href={forgot} target="_blank" rel="noreferrer" className="font-semibold text-leaf underline underline-offset-4">Password bhool gaye?</a>
            </>
          )}
        </p>

        {!embedded && (
          <p className="mt-4 text-center text-sm text-ink/55">
            Sirf order dhoondhna hai? <Link href="/track-order" className="font-semibold text-leaf hover:text-mustard">Order ID se track kariye</Link>
          </p>
        )}
      </div>
    </div>
  );
}
