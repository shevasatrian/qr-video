import Link from "next/link";
import { getVisitorsByName } from "@/lib/admin-queries";
import { formatDayDateWIB, formatDuration, formatTimeWIB } from "@/lib/time";
import EditName from "../_components/EditName";
import SearchBox from "../_components/SearchBox";

export const dynamic = "force-dynamic";

type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>;

export default async function VisitorsPage({ searchParams }: { searchParams: SearchParams }) {
  const raw = (await searchParams).q;
  const q = (Array.isArray(raw) ? raw[0] : raw)?.trim().slice(0, 100) || undefined;
  const { rows: visitors, truncated } = await getVisitorsByName(q);
  const hrefFor = (norm: string) => `/admin/akses?${new URLSearchParams({ nama: norm, range: "all" }).toString()}`;

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="text-lg font-semibold">Per pengunjung</h1>
        <p className="text-sm text-zinc-500 dark:text-zinc-400">
          Akses dengan nama yang sama digabung (huruf besar/kecil tidak dibedakan). Semua waktu.
        </p>
      </div>

      <SearchBox action="/admin/pengunjung" q={q} />

      <p className="text-sm text-zinc-500 dark:text-zinc-400">
        {visitors.length === 0
          ? "Belum ada pengunjung."
          : truncated
            ? `Menampilkan ${visitors.length} pengunjung dengan akses terbaru. Gunakan pencarian untuk menemukan nama lain.`
            : `${visitors.length} pengunjung`}
      </p>

      {visitors.length > 0 ? (
        <>
          <ul className="flex flex-col gap-3 md:hidden">
            {visitors.map((v) => (
              <li
                key={v.norm}
                className="relative rounded-xl border border-zinc-200 bg-white shadow-sm dark:border-zinc-800 dark:bg-zinc-900"
              >
                <Link
                  href={hrefFor(v.norm)}
                  className="block rounded-xl p-4 active:bg-zinc-50 dark:active:bg-zinc-800/50"
                >
                  <div className="pr-28 font-semibold break-words">{v.name}</div>
                  <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm">
                    <span>
                      <strong className="tabular-nums">{v.accesses}</strong> akses
                    </span>
                    <span>
                      Total tonton <strong className="tabular-nums">{formatDuration(v.watchSeconds)}</strong>
                    </span>
                  </div>
                  <div className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                    Terakhir: {formatDayDateWIB(v.lastAccess)} · {formatTimeWIB(v.lastAccess)}
                  </div>
                </Link>
                <div className="absolute top-3 right-3">
                  <EditName target={{ norm: v.norm }} name={v.name} />
                </div>
              </li>
            ))}
          </ul>

          <div className="hidden overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-sm md:block dark:border-zinc-800 dark:bg-zinc-900">
            <table className="w-full text-sm">
              <thead className="bg-zinc-50 text-left text-xs uppercase tracking-wide text-zinc-500 dark:bg-zinc-950 dark:text-zinc-400">
                <tr>
                  <th className="px-4 py-2.5">Nama</th>
                  <th className="px-4 py-2.5">Jumlah akses</th>
                  <th className="px-4 py-2.5">Total lama tonton</th>
                  <th className="px-4 py-2.5">Akses terakhir</th>
                  <th className="px-4 py-2.5 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {visitors.map((v) => (
                  <tr key={v.norm} className="border-t border-zinc-100 hover:bg-zinc-50 dark:border-zinc-800 dark:hover:bg-zinc-800/50">
                    <td className="max-w-64 px-4 py-2.5">
                      <Link href={hrefFor(v.norm)} className="font-medium break-words text-brand-dark hover:underline dark:text-brand">
                        {v.name}
                      </Link>
                    </td>
                    <td className="px-4 py-2.5 tabular-nums">{v.accesses}</td>
                    <td className="px-4 py-2.5 tabular-nums">{formatDuration(v.watchSeconds)}</td>
                    <td className="px-4 py-2.5 whitespace-nowrap">
                      {formatDayDateWIB(v.lastAccess)} · {formatTimeWIB(v.lastAccess)}
                    </td>
                    <td className="px-4 py-2.5 text-right">
                      <EditName target={{ norm: v.norm }} name={v.name} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      ) : null}
    </div>
  );
}
