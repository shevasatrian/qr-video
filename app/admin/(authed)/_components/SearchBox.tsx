type Props = {
  action: string;
  q?: string;
  placeholder?: string;
  /** Query params to keep when searching. */
  hidden?: Record<string, string | undefined>;
};

export default function SearchBox({ action, q, placeholder = "Cari nama…", hidden = {} }: Props) {
  return (
    <form action={action} method="get" role="search" className="flex w-full gap-2 sm:max-w-sm">
      {Object.entries(hidden).map(([k, v]) => (v ? <input key={k} type="hidden" name={k} value={v} /> : null))}
      <label htmlFor="q" className="sr-only">
        Cari nama
      </label>
      <input
        id="q"
        name="q"
        type="search"
        defaultValue={q}
        placeholder={placeholder}
        className="h-10 min-w-0 flex-1 rounded-lg border border-zinc-300 bg-white px-3 text-base text-zinc-900 focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/30 sm:text-sm dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
      />
      <button type="submit" className="h-10 rounded-lg bg-brand px-4 text-sm font-semibold text-white hover:bg-brand-dark">
        Cari
      </button>
    </form>
  );
}
