import { wibDateKey } from "./time";

export type Range = "1d" | "7d" | "30d" | "all";
const RANGES: readonly Range[] = ["1d", "7d", "30d", "all"];
const DAY_MS = 24 * 60 * 60 * 1000;

export function parseRange(v: string | string[] | undefined): Range {
  const value = Array.isArray(v) ? v[0] : v;
  return RANGES.includes(value as Range) ? (value as Range) : "30d";
}

/** WIB midnight of the first day in the range (today counts as day 1); null for "all". */
export function rangeStart(range: Range, now: Date): Date | null {
  if (range === "all") return null;
  const days = { "1d": 1, "7d": 7, "30d": 30 }[range];
  const todayMidnight = new Date(`${wibDateKey(now)}T00:00:00+07:00`);
  return new Date(todayMidnight.getTime() - (days - 1) * DAY_MS);
}

export type Custom = { from: string; to: string };

function validDay(s: string | undefined): s is string {
  if (!s || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const d = new Date(`${s}T00:00:00+07:00`);
  return !Number.isNaN(d.getTime()) && wibDateKey(d) === s;
}

/** Calendar filter (WIB days, inclusive). Only `dari` = one day; swapped if reversed; null if invalid. */
export function parseCustom(dari: string | undefined, sampai: string | undefined): Custom | null {
  if (!validDay(dari)) return null;
  const to = validDay(sampai) ? sampai : dari;
  return dari <= to ? { from: dari, to } : { from: to, to: dari };
}

/** Query window: start inclusive, end exclusive (null = open). A custom date range overrides `range`. */
export function periodWindow(range: Range, custom: Custom | null, now: Date): { start: Date | null; end: Date | null } {
  if (!custom) return { start: rangeStart(range, now), end: null };
  return {
    start: new Date(`${custom.from}T00:00:00+07:00`),
    end: new Date(new Date(`${custom.to}T00:00:00+07:00`).getTime() + DAY_MS),
  };
}
