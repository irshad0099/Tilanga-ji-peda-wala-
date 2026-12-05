"use client";

import { useState } from "react";

export default function LogoutButton({ className = "" }) {
  const [busy, setBusy] = useState(false);
  return (
    <button
      type="button"
      disabled={busy}
      onClick={async () => {
        setBusy(true);
        await fetch("/api/account/logout", { method: "POST" }).catch(() => {});
        window.location.assign("/");
      }}
      className={className}
    >
      {busy ? "…" : "Logout"}
    </button>
  );
}
