type Props = { range: string; q?: string; nama?: string; dari?: string; sampai?: string };

/** Plain links: the browser downloads the file, no client JS needed. */
export default function DownloadReport({ range, q, nama, dari, sampai }: Props) {
  const href = (format: "xlsx" | "pdf") => {
    const params = new URLSearchParams({ format, range });
    if (q) params.set("q", q);
    if (nama) params.set("nama", nama);
    if (dari) params.set("dari", dari);
    if (sampai) params.set("sampai", sampai);
    return `/admin/laporan?${params.toString()}`;
  };
  const cls =
    "inline-flex h-9 items-center rounded-lg border border-brand-dark px-3 text-sm font-medium text-brand-dark hover:bg-brand-light dark:border-brand dark:text-brand dark:hover:bg-zinc-800";
  return (
    <div role="group" aria-label="Unduh laporan" className="flex flex-wrap items-center gap-2">
      <span className="text-sm text-zinc-500 dark:text-zinc-400">Unduh laporan:</span>
      <a href={href("xlsx")} download className={cls}>
        Excel (.xlsx)
      </a>
      <a href={href("pdf")} download className={cls}>
        PDF
      </a>
    </div>
  );
}
