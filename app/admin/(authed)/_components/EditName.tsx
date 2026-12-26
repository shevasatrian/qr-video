"use client";

import { useRouter } from "next/navigation";
import { useId, useState, useTransition, type FormEvent } from "react";
import { isValidName, NAME_MAX, NAME_MIN, normalizeName } from "@/lib/name";

type Props = {
  /** One access (`id`), or every access under a normalized name (`norm`). */
  target: { id: string } | { norm: string };
  name: string | null;
};

const INVALID = `Nama harus ${NAME_MIN}–${NAME_MAX} karakter.`;

export function renameError(status: number): string {
  if (status === 400) return INVALID;
  if (status === 401) return "Sesi admin habis. Silakan masuk lagi.";
  if (status === 404) return "Data tidak ditemukan. Muat ulang halaman.";
  return "Gagal menyimpan. Coba lagi.";
}

export default function EditName({ target, name }: Props) {
  const router = useRouter();
  const inputId = useId();
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState("");
  const [error, setError] = useState<string | null>(null);
  /** Accesses already using the new name; set while waiting for the merge to be confirmed. */
  const [existing, setExisting] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [refreshing, startRefresh] = useTransition();
  const busy = saving || refreshing;

  function start() {
    setValue(name ?? "");
    setError(null);
    setExisting(null);
    setOpen(true);
  }

  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    const nama = normalizeName(value);
    if (!isValidName(nama)) {
      setError(INVALID);
      return;
    }
    if (nama === name) {
      setOpen(false);
      return;
    }

    setSaving(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/nama", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...target, nama, ...(existing !== null && { gabung: true }) }),
      });
      if (res.ok) {
        // Close together with the refreshed data, so the old name does not flash back.
        startRefresh(() => {
          router.refresh();
          setOpen(false);
        });
      } else if (res.status === 409) {
        setExisting(((await res.json()) as { existing: number }).existing);
      } else {
        setError(renameError(res.status));
      }
    } catch {
      setError(renameError(0));
    } finally {
      setSaving(false);
    }
  }

  if (!open) {
    return (
      <button
        type="button"
        onClick={start}
        aria-label={name ? `Edit nama ${name}` : "Edit nama"}
        className="-ml-2 rounded-lg px-2 py-1.5 text-xs font-medium text-zinc-600 underline hover:text-brand-dark dark:text-zinc-300 dark:hover:text-brand"
      >
        Edit nama
      </button>
    );
  }

  return (
    <form onSubmit={save} noValidate className="mt-2 flex w-full max-w-sm flex-col gap-2">
      <label htmlFor={inputId} className="sr-only">
        Nama baru
      </label>
      <input
        id={inputId}
        type="text"
        value={value}
        onChange={(e) => {
          setValue(e.target.value);
          setError(null);
          setExisting(null);
        }}
        onKeyDown={(e) => {
          if (e.key === "Escape" && !busy) setOpen(false);
        }}
        disabled={busy}
        autoFocus
        autoComplete="off"
        autoCapitalize="words"
        maxLength={NAME_MAX}
        aria-invalid={error ? true : undefined}
        aria-describedby={error || existing !== null ? `${inputId}-pesan` : undefined}
        className="h-10 w-full min-w-0 rounded-lg border border-zinc-300 bg-white px-3 text-base text-zinc-900 focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/30 sm:text-sm dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
      />
      {error ? (
        <p id={`${inputId}-pesan`} role="alert" className="text-sm text-red-700 dark:text-red-400">
          {error}
        </p>
      ) : existing !== null ? (
        <p id={`${inputId}-pesan`} role="alert" className="text-sm break-words text-amber-800 dark:text-amber-300">
          Nama ini sudah dipakai di {existing} akses lain. Jika dilanjutkan, keduanya digabung dan tidak bisa dipisahkan
          lagi.
        </p>
      ) : null}
      <div className="flex flex-wrap gap-2">
        <button
          type="submit"
          disabled={busy}
          className="h-10 rounded-lg bg-brand px-4 text-sm font-semibold text-white hover:bg-brand-dark disabled:opacity-60"
        >
          {busy ? "Menyimpan…" : existing !== null ? "Gabungkan" : "Simpan"}
        </button>
        <button
          type="button"
          onClick={() => setOpen(false)}
          disabled={busy}
          className="h-10 rounded-lg border border-zinc-300 px-4 text-sm font-medium disabled:opacity-60 dark:border-zinc-700"
        >
          Batal
        </button>
      </div>
    </form>
  );
}
