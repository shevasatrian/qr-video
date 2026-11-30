"use client";

import Image from "next/image";
import { useState, type FormEvent } from "react";
import { isValidName, NAME_MAX, NAME_MIN, normalizeName } from "@/lib/name";

type Props = {
  onSubmit: (name: string) => void;
};

export default function NameForm({ onSubmit }: Props) {
  const [value, setValue] = useState("");
  const [error, setError] = useState<string | null>(null);

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!isValidName(value)) {
      setError(`Nama minimal ${NAME_MIN} karakter`);
      return;
    }
    onSubmit(normalizeName(value));
  }

  return (
    <main className="flex min-h-dvh flex-col items-center bg-brand px-6 pb-10 pt-[12vh] text-white">
      <div className="w-full max-w-sm">
        <div className="mx-auto w-fit rounded-full bg-white/90 px-6 py-3 shadow-lg shadow-black/10">
          <Image
            src="/logo-poltekkes.png"
            alt="Kemenkes Poltekkes Palembang"
            width={640}
            height={158}
            priority
            className="h-auto w-52 sm:w-60"
          />
        </div>

        <h1 className="mt-8 text-center text-2xl font-semibold">Selamat Datang</h1>
        <p className="mt-2 text-center text-base text-white/90">
          Silakan isi nama Anda untuk menonton video
        </p>

        <form onSubmit={handleSubmit} noValidate className="mt-8 flex flex-col gap-4">
          <label htmlFor="viewer-name" className="sr-only">
            Nama lengkap
          </label>
          <div className="relative">
            <PersonIcon className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-zinc-700" />
            <input
              id="viewer-name"
              name="name"
              type="text"
              value={value}
              onChange={(e) => {
                setValue(e.target.value);
                if (error) setError(null);
              }}
              placeholder="Nama lengkap"
              autoComplete="name"
              autoCapitalize="words"
              enterKeyHint="go"
              maxLength={NAME_MAX}
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? "viewer-name-error" : undefined}
              className="h-14 w-full rounded-xl bg-white/85 pl-12 pr-4 text-base text-zinc-900 shadow-[0_0_0_3px_rgba(255,255,255,0.35)] placeholder:text-zinc-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-white"
            />
          </div>
          {error ? (
            <p id="viewer-name-error" role="alert" className="-mt-1 text-sm font-medium text-yellow-100">
              {error}
            </p>
          ) : null}
          <button
            type="submit"
            className="h-12 w-full rounded-xl bg-white text-base font-semibold text-brand-dark shadow-md transition hover:bg-white/90 active:scale-[0.99]"
          >
            Tonton Video
          </button>
          <p className="text-center text-xs leading-relaxed text-white/80">
            Nama Anda dicatat bersama waktu akses, perkiraan lokasi, jenis perangkat,
            dan bagian video yang ditonton.
          </p>
        </form>
      </div>
    </main>
  );
}

function PersonIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
      <path d="M12 12a5 5 0 1 0 0-10 5 5 0 0 0 0 10Zm0 2c-4.42 0-8 2.24-8 5v1a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-1c0-2.76-3.58-5-8-5Z" />
    </svg>
  );
}
