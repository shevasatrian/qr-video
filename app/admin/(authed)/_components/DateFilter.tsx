type Props = {
  action: string;
  dari?: string;
  sampai?: string;
  /** Query params to keep when applying (e.g. q, nama). */
  hidden?: Record<string, string | undefined>;
};

/** Native calendar pickers in a GET form; `dari`/`sampai` override the range tabs. */
export default function DateFilter({ action, dari, sampai, hidden = {} }: Props) {
  const input =
    "h-10 min-w-0 flex-1 rounded-lg border border-zinc-300 bg-white px-2 text-base text-zinc-900 focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/30 sm:flex-none sm:text-sm dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100";
  return (
    <form action={action} method="get" aria-label="Filter tanggal" className="flex flex-wrap items-end gap-2">
      {Object.entries(hidden).map(([k, v]) => (v ? <input key={k} type="hidden" name={k} value={v} /> : null))}
      <label className="flex min-w-0 flex-1 flex-col gap-1 text-xs text-zinc-500 sm:flex-none dark:text-zinc-400">
        Dari tanggal
        <input type="date" name="dari" defaultValue={dari} required className={input} />
      </label>
      <label className="flex min-w-0 flex-1 flex-col gap-1 text-xs text-zinc-500 sm:flex-none dark:text-zinc-400">
        Sampai tanggal
        <input type="date" name="sampai" defaultValue={sampai} className={input} />
      </label>
      <button type="submit" className="h-10 rounded-lg bg-brand px-4 text-sm font-semibold text-white hover:bg-brand-dark">
        Terapkan
      </button>
    </form>
  );
}
