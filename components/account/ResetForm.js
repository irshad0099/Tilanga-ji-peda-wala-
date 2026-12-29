"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import PasswordInput from "@/components/account/PasswordInput";

// Step 2: the link from the email lands here with ?token=…
export default function ResetForm() {
  const [token, setToken] = useState(null);
  const [f, setF] = useState({ password: "", confirm: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setToken(new URLSearchParams(window.location.search).get("token") || "");
  }, []);

  async function submit(e) {
    e.preventDefault();
    if (f.password.length < 6) return setError("Password kam se kam 6 akshar ka rakhiye.");
    if (f.password !== f.confirm) return setError("Dono password ek jaise nahi hain.");
    setBusy(true);
    const res = await fetch("/api/account/reset", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token, password: f.password }),
    }).catch(() => null);
    const data = res ? await res.json().catch(() => ({})) : {};
    if (res?.ok) {
      window.location.assign("/account");
      return;
    }
    setBusy(false);
    setError(data.error || "Kuch gadbad hui. Dobara kariye.");
  }

  const cls = "w-full rounded-lg border border-leaf/30 bg-cream px-4 py-3 text-[15px] outline-none focus:border-leaf";
  return (
    <div className="mx-auto max-w-md px-4 py-14 sm:px-6">
      <div className="rounded-2xl border border-gold/40 bg-cream-dark/30 p-7 sm:p-8">
        <h1 className="text-center font-display text-3xl text-leaf">Naya password banaiye</h1>
        {token === "" ? (
          <p className="mt-5 text-center text-[15px] text-ink/70">
            Ye link adhoora hai.{" "}
            <Link href="/forgot-password" className="font-semibold text-leaf underline underline-offset-4">Naya link mangaiye</Link>
          </p>
        ) : (
          <form onSubmit={submit} noValidate className="mt-6 space-y-4">
            <PasswordInput value={f.password} onChange={(e) => (setF({ ...f, password: e.target.value }), setError(""))} autoComplete="new-password" placeholder="Naya password (kam se kam 6 akshar)" className={cls} />
            <PasswordInput value={f.confirm} onChange={(e) => (setF({ ...f, confirm: e.target.value }), setError(""))} autoComplete="new-password" placeholder="Password dobara" className={cls} />
            {error && (
              <p className="text-sm font-semibold text-mustard">
                {error}{" "}
                {/purana|galat/i.test(error) && <Link href="/forgot-password" className="underline">Naya link</Link>}
              </p>
            )}
            <button disabled={busy || token === null} className="w-full rounded-lg bg-leaf py-3.5 text-[15px] font-bold text-cream btn-3d hover:bg-leaf-dark disabled:opacity-70">
              {busy ? "Ruko…" : "Password badliye aur login kariye"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
