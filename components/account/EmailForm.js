"use client";

import { useState } from "react";

// Shown on My Account when the customer has no email yet — without one they
// can't reset a forgotten password themselves.
export default function EmailForm() {
  const [email, setEmail] = useState("");
  const [state, setState] = useState({ busy: false, error: "", saved: "" });

  async function submit(e) {
    e.preventDefault();
    setState({ busy: true, error: "", saved: "" });
    const res = await fetch("/api/account/email", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email }),
    }).catch(() => null);
    const data = res ? await res.json().catch(() => ({})) : {};
    if (res?.ok) setState({ busy: false, error: "", saved: data.email });
    else setState({ busy: false, error: data.error || "Save nahi hua. Dobara kariye.", saved: "" });
  }

  if (state.saved) {
    return <p className="mt-6 rounded-2xl border border-leaf/20 bg-leaf/5 px-5 py-4 text-sm text-leaf">✓ Email jud gaya: <b>{state.saved}</b>. Ab password bhoolne par isi par link aayega.</p>;
  }
  return (
    <form onSubmit={submit} className="mt-6 rounded-2xl border-2 border-dashed border-mustard/50 bg-mustard/5 p-5">
      <p className="font-display text-lg text-leaf">Apna email jodiye</p>
      <p className="mt-1 text-sm text-ink/65">Password bhool gaye to isi email par naya password banane ka link aayega.</p>
      <div className="mt-3 flex flex-col gap-2 sm:flex-row">
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value.trim())}
          autoComplete="email"
          placeholder="aapka@gmail.com"
          className="w-full rounded-lg border border-leaf/30 bg-cream px-4 py-2.5 text-[15px] outline-none focus:border-leaf"
        />
        <button disabled={state.busy} className="shrink-0 rounded-lg bg-leaf px-5 py-2.5 text-sm font-bold text-cream hover:bg-leaf-dark disabled:opacity-70">
          {state.busy ? "…" : "Save"}
        </button>
      </div>
      {state.error && <p className="mt-2 text-sm font-semibold text-mustard">{state.error}</p>}
    </form>
  );
}
