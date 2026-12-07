import Link from "next/link";
import type { Range } from "@/lib/range";

const OPTIONS: { value: Range; label: string }[] = [
  { value: "1d", label: "1 hari" },
  { value: "7d", label: "7 hari" },
  { value: "30d", label: "30 hari" },
  { value: "all", label: "Semua" },
];

type Props = {
  current: Range | null;
  basePath: string;
  /** Other query params to keep (e.g. q, nama). */
  extra?: Record<string, string | undefined>;
};

export default function RangeTabs({ current, basePath, extra = {} }: Props) {
  return (
    <div role="group" aria-label="Rentang waktu" className="inline-flex rounded-lg border border-zinc-300 bg-white p-0.5 text-sm dark:border-zinc-700 dark:bg-zinc-900">
      {OPTIONS.map((o) => {
        const params = new URLSearchParams();
        for (const [k, v] of Object.entries(extra)) if (v) params.set(k, v);
        params.set("range", o.value);
        const active = o.value === current;
        return (
          <Link
            key={o.value}
            href={`${basePath}?${params.toString()}`}
            aria-current={active ? "true" : undefined}
            className={
              "rounded-md px-3 py-1.5 font-medium " +
              (active
                ? "bg-brand text-white"
                : "text-zinc-600 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800")
            }
          >
            {o.label}
          </Link>
        );
      })}
    </div>
  );
}
