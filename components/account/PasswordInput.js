"use client";

import { useState } from "react";

// A password box with an eye button on the right: tap it to see what you
// typed (and tap again to hide it). Every other prop goes to the <input>.
export default function PasswordInput({ className = "", ...props }) {
  const [shown, setShown] = useState(false);
  return (
    <div className="relative">
      <input {...props} type={shown ? "text" : "password"} autoCapitalize="none" autoCorrect="off" spellCheck={false} className={`${className} pr-12`} />
      <button
        type="button"
        onClick={() => setShown((s) => !s)}
        aria-label={shown ? "Password chhupao" : "Password dikhao"}
        aria-pressed={shown}
        title={shown ? "Password chhupao" : "Password dikhao"}
        className="absolute inset-y-0 right-0 flex w-12 items-center justify-center rounded-r-lg text-ink/50 transition hover:text-leaf focus-visible:text-leaf focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-leaf"
      >
        {shown ? (
          // Eye with a line through it: the password is showing, tap to hide.
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M10.6 5.1A10.5 10.5 0 0 1 12 5c6.5 0 10 7 10 7a17.6 17.6 0 0 1-2.6 3.6M6.6 6.6C3.8 8.4 2 12 2 12s3.5 7 10 7a9.6 9.6 0 0 0 5.4-1.6" />
            <path d="M9.9 9.9a3 3 0 0 0 4.2 4.2" />
            <path d="M3 3l18 18" />
          </svg>
        ) : (
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" />
            <circle cx="12" cy="12" r="3" />
          </svg>
        )}
      </button>
    </div>
  );
}
