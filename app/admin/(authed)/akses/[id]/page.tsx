import Link from "next/link";
import { notFound } from "next/navigation";
import { getAccess, getLatestDuration } from "@/lib/admin-queries";
import { isUuid } from "@/lib/ids";
import { formatDateTimeWIB, formatDuration } from "@/lib/time";
import { displayName, Progress, progressOf } from "../../_components/AccessBits";
import EditName from "../../_components/EditName";
import WatchTimeline from "../../_components/WatchTimeline";

export const dynamic = "force-dynamic";

type Params = Promise<{ id: string }>;

export default async function AccessDetailPage({ params }: { params: Params }) {
  const { id } = await params;
  if (!isUuid(id)) notFound();

  const [access, latestDuration] = await Promise.all([getAccess(id), getLatestDuration()]);
  if (!access) notFound();

  const length =
    access.video_duration_sec ??
    latestDuration ??
    Math.max(1, ...access.intervals.map((i) => i.end));
  const location = [access.city, access.country].filter(Boolean).join(", ") || "—";

  return (
    <div className="flex flex-col gap-4">
      <Link href="/admin/akses" className="text-sm font-medium text-brand-dark hover:underline dark:text-brand">
        ← Kembali ke daftar akses
      </Link>

      <section className="rounded-xl border border-zinc-200 bg-white p-4 shadow-sm sm:p-5 dark:border-zinc-800 dark:bg-zinc-900">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <h1 className="text-lg font-semibold break-words">{displayName(access.viewer_name)}</h1>
            <p className="text-sm text-zinc-600 dark:text-zinc-300">{formatDateTimeWIB(access.started_at)}</p>
          </div>
          <EditName target={{ id: access.id }} name={access.viewer_name} />
        </div>

        <dl className="mt-4 grid grid-cols-2 gap-x-6 gap-y-3 text-sm sm:grid-cols-3">
          <Field label="Lama tonton" value={formatDuration(access.unique_watch_seconds)} />
          <div>
            <dt className="text-xs uppercase tracking-wide text-zinc-500 dark:text-zinc-400">Progres</dt>
            <dd className="mt-1">
              <Progress value={progressOf(access, latestDuration)} completed={access.completed} />
            </dd>
          </div>
          <Field label="Lokasi" value={location} />
          <Field label="Perangkat" value={access.device_type ?? "—"} />
          <Field label="Sistem operasi" value={access.os ?? "—"} />
          <Field label="Browser" value={access.browser ?? "—"} />
          <Field label="Bahasa" value={access.language ?? "—"} />
          <Field label="Zona waktu" value={access.timezone ?? "—"} />
          <Field
            label="Layar"
            value={access.screen_w && access.screen_h ? `${access.screen_w}×${access.screen_h}` : "—"}
          />
        </dl>
      </section>

      <section className="rounded-xl border border-zinc-200 bg-white p-4 shadow-sm sm:p-5 dark:border-zinc-800 dark:bg-zinc-900">
        <h2 className="mb-3 text-sm font-semibold">Bagian video yang ditonton</h2>
        {access.intervals.length === 0 ? (
          <p className="text-sm text-zinc-500">Belum ada bagian video yang diputar.</p>
        ) : (
          <>
            <WatchTimeline intervals={access.intervals} length={length} />
            <details className="mt-3 text-sm">
              <summary className="cursor-pointer text-zinc-600 dark:text-zinc-300">
                Rincian rentang ({access.intervals.length})
              </summary>
              <ul className="mt-2 grid grid-cols-2 gap-1 font-mono text-xs text-zinc-600 sm:grid-cols-4 dark:text-zinc-400">
                {access.intervals.map((i, idx) => (
                  <li key={idx}>
                    {i.start.toFixed(1)}–{i.end.toFixed(1)} dtk
                  </li>
                ))}
              </ul>
            </details>
          </>
        )}
      </section>
    </div>
  );
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs uppercase tracking-wide text-zinc-500 dark:text-zinc-400">{label}</dt>
      <dd className="mt-0.5 break-words">{value}</dd>
    </div>
  );
}
