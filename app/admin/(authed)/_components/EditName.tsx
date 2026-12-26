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

  return (
    <>
      <button
        type="button"
        onClick={start}
        aria-label={name ? `Edit nama ${name}` : "Edit nama"}
        className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg border border-brand/30 bg-brand-light px-3 text-sm font-medium whitespace-nowrap text-brand-dark transition-colors hover:border-brand-dark hover:bg-brand-dark hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand dark:border-brand/40 dark:bg-brand/15 dark:text-brand-light dark:hover:bg-brand-dark"
      >
        <PencilIcon className="h-3.5 w-3.5" />
        Edit nama
      </button>

      {open ? (
        <dialog
          ref={showModal}
          aria-labelledby={`${inputId}-judul`}
          onCancel={(e) => {
            if (busy) e.preventDefault();
          }}
          onClose={() => setOpen(false)}
          className="m-auto w-[calc(100%-2rem)] max-w-md rounded-2xl bg-white p-5 text-left text-base whitespace-normal text-zinc-900 shadow-xl backdrop:bg-black/50 dark:bg-zinc-900 dark:text-zinc-100"
        >
          <form onSubmit={save} noValidate className="flex flex-col gap-3">
            <div>
              <h2 id={`${inputId}-judul`} className="text-lg font-semibold">
                Edit nama
              </h2>
              <p className="mt-0.5 text-sm text-zinc-600 dark:text-zinc-300">
                {"norm" in target ? "Berlaku untuk semua akses dengan nama ini." : "Hanya berlaku untuk akses ini."}
              </p>
            </div>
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
              disabled={busy}
              autoComplete="off"
              autoCapitalize="words"
              maxLength={NAME_MAX}
              aria-invalid={error ? true : undefined}
              aria-describedby={error || existing !== null ? `${inputId}-pesan` : undefined}
              className="h-11 w-full min-w-0 rounded-lg border border-zinc-300 bg-white px-3 text-base text-zinc-900 focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/30 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
            />
            {error ? (
              <p id={`${inputId}-pesan`} role="alert" className="text-sm text-red-700 dark:text-red-400">
                {error}
              </p>
            ) : existing !== null ? (
              <p
                id={`${inputId}-pesan`}
                role="alert"
                className="rounded-lg bg-amber-100 px-3 py-2 text-sm text-amber-900 dark:bg-amber-900/40 dark:text-amber-200"
              >
                Nama ini sudah dipakai di {existing} akses lain. Jika dilanjutkan, keduanya digabung dan tidak bisa
                dipisahkan lagi.
              </p>
            ) : null}
            <div className="mt-1 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setOpen(false)}
                disabled={busy}
                className="h-10 rounded-lg border border-zinc-300 px-4 text-sm font-medium disabled:opacity-60 dark:border-zinc-700"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={busy}
                className="h-10 rounded-lg bg-brand px-4 text-sm font-semibold text-white hover:bg-brand-dark disabled:opacity-60"
              >
                {busy ? "Menyimpan…" : existing !== null ? "Gabungkan" : "Simpan"}
              </button>
            </div>
          </form>
        </dialog>
      ) : null}
    </>
  );
}

function showModal(el: HTMLDialogElement | null) {
  if (el && !el.open) el.showModal();
}

function PencilIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d="M4 20h4L19 9l-4-4L4 16v4ZM13 7l4 4" />
    </svg>
  );
}
