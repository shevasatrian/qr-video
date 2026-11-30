"use client";

import { useState } from "react";

const ACK_KEY = "qrv_privacy_ack";

function readNeedsBanner(): boolean {
  try {
    return window.localStorage.getItem(ACK_KEY) !== "1";
  } catch {
    return true;
  }
}

// Rendered only after the name form is submitted (client-side), so reading
// localStorage in the initializer cannot cause a hydration mismatch.
export default function PrivacyBanner() {
  const [visible, setVisible] = useState(readNeedsBanner);

  if (!visible) return null;

  return (
    <div className="fixed inset-x-0 bottom-0 z-50 border-t border-zinc-200 bg-white/95 px-4 py-3 text-sm text-zinc-700 backdrop-blur dark:border-zinc-800 dark:bg-zinc-950/95 dark:text-zinc-200">
      <div className="mx-auto flex max-w-3xl flex-col gap-2 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
        <p className="leading-snug">
          Halaman ini mencatat nama yang Anda isi, waktu akses, perkiraan lokasi
          (negara/kota), jenis perangkat, dan bagian video yang Anda tonton.
          Kami tidak mengumpulkan email atau lokasi persis Anda.
        </p>
        <button
          type="button"
          className="h-10 shrink-0 self-end rounded-lg bg-brand px-4 text-sm font-semibold text-white hover:bg-brand-dark sm:self-auto"
          onClick={() => {
            try {
              window.localStorage.setItem(ACK_KEY, "1");
            } catch {
              // ignore
            }
            setVisible(false);
          }}
        >
          Mengerti
        </button>
      </div>
    </div>
  );
}
