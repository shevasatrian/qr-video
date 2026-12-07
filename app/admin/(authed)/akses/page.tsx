import Link from "next/link";
import { ACCESS_PAGE_SIZE, getAccessList, getLatestDuration } from "@/lib/admin-queries";
import { pageSummary } from "@/lib/paging";
import { parseCustom, parseRange, periodWindow } from "@/lib/range";
import { formatDayDateWIB, formatDuration, formatTimeWIB } from "@/lib/time";
import { deviceText, displayName, Progress, progressOf } from "../_components/AccessBits";
import DateFilter from "../_components/DateFilter";
import DownloadReport from "../_components/DownloadReport";
import RangeTabs from "../_components/RangeTabs";
import SearchBox from "../_components/SearchBox";

export const dynamic = "force-dynamic";

type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>;

function one(v: string | string[] | undefined): string | undefined {
  const s = (Array.isArray(v) ? v[0] : v)?.trim();
  return s ? s.slice(0, 100) : undefined;
}

export default async function AccessListPage({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const range = parseRange(sp.range);
  const q = one(sp.q);
  const nama = one(sp.nama);
  const page = Math.max(1, Number.parseInt(one(sp.page) ?? "1", 10) || 1);
  const custom = parseCustom(one(sp.dari), one(sp.sampai));
  const { start, end } = periodWindow(range, custom, new Date());

  const [{ rows, total }, latestDuration] = await Promise.all([
    getAccessList({ start, end, q, nama, page }),
    getLatestDuration(),
  ]);

  const to = Math.min(total, (page - 1) * ACCESS_PAGE_SIZE + rows.length);
  const keep = { range, q, nama, dari: custom?.from, sampai: custom?.to };
  const pageHref = (p: number) => {
    const params = new URLSearchParams();
    for (const [k, v] of Object.entries(keep)) if (v) params.set(k, v);
    params.set("page", String(p));
    return `/admin/akses?${params.toString()}`;
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-lg font-semibold">Daftar akses</h1>
        <RangeTabs current={custom ? null : range} basePath="/admin/akses" extra={{ q, nama }} />
      </div>

      <DateFilter action="/admin/akses" dari={custom?.from} sampai={custom?.to} hidden={{ q, nama }} />

      <SearchBox action="/admin/akses" q={q} hidden={{ range, nama, dari: custom?.from, sampai: custom?.to }} />

      <DownloadReport range={range} q={q} nama={nama} dari={custom?.from} sampai={custom?.to} />

      {nama ? (
        <p className="flex flex-wrap items-center gap-2 text-sm">
          <span className="rounded-full bg-brand-light px-3 py-1 font-medium text-brand-dark">
            Pengunjung: {rows[0]?.viewer_name ?? nama}
          </span>
          <Link href={`/admin/akses?${new URLSearchParams({ range, ...(custom && { dari: custom.from, sampai: custom.to }) })}`} className="text-brand-dark underline dark:text-brand">
            Tampilkan semua
          </Link>
        </p>
      ) : null}

      <p className="text-sm text-zinc-500 dark:text-zinc-400">
        {pageSummary({ page, pageSize: ACCESS_PAGE_SIZE, shown: rows.length, total })}
        {rows.length === 0 && total > 0 ? (
          <>
            {" "}
            <Link href={pageHref(1)} className="text-brand-dark underline dark:text-brand">
              Ke halaman 1
            </Link>
          </>
        ) : null}
      </p>

      {rows.length > 0 ? (
        <>
          {/* Phone: cards */}
          <ul className="flex flex-col gap-3 md:hidden">
            {rows.map((r) => (
              <li key={r.id}>
                <Link
                  href={`/admin/akses/${r.id}`}
                  className="block rounded-xl border border-zinc-200 bg-white p-4 shadow-sm active:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900"
                >
                  <div className="font-semibold break-words">{displayName(r.viewer_name)}</div>
                  <div className="mt-0.5 text-sm text-zinc-600 dark:text-zinc-300">
                    {formatDayDateWIB(r.started_at)} · {formatTimeWIB(r.started_at)}
                  </div>
                  <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-sm">
                    <span>
                      Lama tonton <strong className="tabular-nums">{formatDuration(r.unique_watch_seconds)}</strong>
                    </span>
                    <Progress value={progressOf(r, latestDuration)} completed={r.completed} />
                  </div>
                  <div className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">{deviceText(r)}</div>
                </Link>
              </li>
            ))}
          </ul>

          {/* Tablet/desktop: table */}
          <div className="hidden overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-sm md:block dark:border-zinc-800 dark:bg-zinc-900">
            <table className="w-full text-sm">
              <thead className="bg-zinc-50 text-left text-xs uppercase tracking-wide text-zinc-500 dark:bg-zinc-950 dark:text-zinc-400">
                <tr>
                  <th className="px-4 py-2.5">Nama</th>
                  <th className="px-4 py-2.5">Hari &amp; tanggal</th>
                  <th className="px-4 py-2.5">Jam</th>
                  <th className="px-4 py-2.5">Lama tonton</th>
                  <th className="px-4 py-2.5">Progres</th>
                  <th className="px-4 py-2.5">Perangkat</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.id} className="border-t border-zinc-100 hover:bg-zinc-50 dark:border-zinc-800 dark:hover:bg-zinc-800/50">
                    <td className="max-w-56 px-4 py-2.5">
                      <Link href={`/admin/akses/${r.id}`} className="font-medium break-words text-brand-dark hover:underline dark:text-brand">
                        {displayName(r.viewer_name)}
                      </Link>
                    </td>
                    <td className="px-4 py-2.5 whitespace-nowrap">{formatDayDateWIB(r.started_at)}</td>
                    <td className="px-4 py-2.5 whitespace-nowrap tabular-nums">{formatTimeWIB(r.started_at)}</td>
                    <td className="px-4 py-2.5 whitespace-nowrap tabular-nums">{formatDuration(r.unique_watch_seconds)}</td>
                    <td className="px-4 py-2.5">
                      <Progress value={progressOf(r, latestDuration)} completed={r.completed} />
                    </td>
                    <td className="px-4 py-2.5 text-zinc-600 dark:text-zinc-300">{deviceText(r)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      ) : null}

      {total > ACCESS_PAGE_SIZE ? (
        <nav aria-label="Halaman" className="flex items-center justify-between gap-3 text-sm">
          {page > 1 ? (
            <Link href={pageHref(page - 1)} className="rounded-lg border border-zinc-300 px-4 py-2 font-medium dark:border-zinc-700">
              ← Sebelumnya
            </Link>
          ) : (
            <span />
          )}
          {rows.length > 0 && to < total ? (
            <Link href={pageHref(page + 1)} className="rounded-lg border border-zinc-300 px-4 py-2 font-medium dark:border-zinc-700">
              Berikutnya →
            </Link>
          ) : null}
        </nav>
      ) : null}
    </div>
  );
}
