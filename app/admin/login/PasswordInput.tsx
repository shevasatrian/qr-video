"use client";

import { useState } from "react";

export default function PasswordInput({ invalid }: { invalid: boolean }) {
  const [visible, setVisible] = useState(false);

  return (
    <div className="relative">
      <input
        type={visible ? "text" : "password"}
        id="password"
        name="password"
        required
        autoFocus
        autoComplete="current-password"
        autoCapitalize="none"
        spellCheck={false}
        placeholder="Kata sandi"
        aria-invalid={invalid ? true : undefined}
        aria-describedby={invalid ? "password-error" : undefined}
        className="h-14 w-full rounded-xl bg-white/85 pl-4 pr-14 text-base text-zinc-900 shadow-[0_0_0_3px_rgba(255,255,255,0.35)] placeholder:text-zinc-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-white"
      />
      <button
        type="button"
        onClick={() => setVisible(!visible)}
        aria-label={visible ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
        className="absolute right-1 top-1 flex h-12 w-12 items-center justify-center rounded-lg text-zinc-700 focus-visible:outline-2 focus-visible:outline-brand"
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
          className="h-6 w-6"
        >
          <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" />
          <circle cx="12" cy="12" r="3" />
          {visible ? <path d="M4 4l16 16" /> : null}
        </svg>
      </button>
    </div>
  );
}
