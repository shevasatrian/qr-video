import type { AccessRow } from "@/lib/admin-queries";

export function displayName(name: string | null): string {
  return name ?? "(tanpa nama)";
}

export function deviceText(r: Pick<AccessRow, "device_type" | "os" | "browser">): string {
  return [r.device_type, r.os, r.browser].filter(Boolean).join(" · ") || "—";
}

/** Fraction of the video reached (0–1), or null when the duration is unknown. */
export function progressOf(r: Pick<AccessRow, "max_position_sec" | "video_duration_sec">, fallbackDuration: number | null): number | null {
  const d = r.video_duration_sec ?? fallbackDuration;
  if (!d || d <= 0) return null;
  return Math.min(1, r.max_position_sec / d);
}

export function Progress({ value, completed }: { value: number | null; completed: boolean }) {
  return (
    <div className="flex items-center gap-2">
      {value === null ? (
        <span className="text-xs text-zinc-400">—</span>
      ) : (
        <div className="h-1.5 w-20 overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-700" title={`${Math.round(value * 100)}%`}>
          <div className="h-full rounded-full bg-brand" style={{ width: `${Math.round(value * 100)}%` }} />
        </div>
      )}
      {completed ? (
        <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300">
          Selesai
        </span>
      ) : value !== null ? (
        <span className="text-xs tabular-nums text-zinc-500">{Math.round(value * 100)}%</span>
      ) : null}
    </div>
  );
}
