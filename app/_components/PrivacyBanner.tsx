"use client";

import { useEffect, useState } from "react";

const ACK_KEY = "qrv_privacy_ack";

export default function PrivacyBanner() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    try {
      if (window.localStorage.getItem(ACK_KEY) !== "1") setVisible(true);
    } catch {
      setVisible(true);
    }
  }, []);

  if (!visible) return null;

  return (
    <div className="fixed inset-x-0 bottom-0 z-50 border-t border-zinc-200 bg-white/95 px-4 py-3 text-sm text-zinc-700 backdrop-blur dark:border-zinc-800 dark:bg-black/95 dark:text-zinc-200">
      <div className="mx-auto flex max-w-3xl flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <p className="leading-snug">
          This page records that you visited and how much of the video you watched.
          We store an anonymous ID in your browser, your approximate location
          (country/city), device type, and which seconds of the video you played.
          We do not collect your name, email, or precise location.
        </p>
        <button
          type="button"
          className="self-end rounded-md border border-zinc-300 bg-zinc-100 px-3 py-1 text-xs font-medium hover:bg-zinc-200 dark:border-zinc-700 dark:bg-zinc-900 dark:hover:bg-zinc-800"
          onClick={() => {
            try {
              window.localStorage.setItem(ACK_KEY, "1");
            } catch {
              // ignore
            }
            setVisible(false);
          }}
        >
          Dismiss
        </button>
      </div>
    </div>
  );
}
