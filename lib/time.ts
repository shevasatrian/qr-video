const TZ = "Asia/Jakarta";

function parts(d: Date, opts: Intl.DateTimeFormatOptions): Record<string, string> {
  const out: Record<string, string> = {};
  for (const p of new Intl.DateTimeFormat("id-ID", { timeZone: TZ, ...opts }).formatToParts(d)) {
    out[p.type] = p.value;
  }
  return out;
}

/** "Senin, 30 Nov 2026" */
export function formatDayDateWIB(d: Date): string {
  const p = parts(d, { weekday: "long", day: "numeric", month: "short", year: "numeric" });
  return `${p.weekday}, ${p.day} ${p.month} ${p.year}`;
}

/** "30 Nov 2026" */
export function formatDateWIB(d: Date): string {
  const p = parts(d, { day: "numeric", month: "short", year: "numeric" });
  return `${p.day} ${p.month} ${p.year}`;
}

/** "19.42 WIB" */
export function formatTimeWIB(d: Date): string {
  const p = parts(d, { hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
  return `${p.hour}.${p.minute} WIB`;
}

/** "Senin, 30 Nov 2026 · 19.42 WIB" */
export function formatDateTimeWIB(d: Date): string {
  return `${formatDayDateWIB(d)} · ${formatTimeWIB(d)}`;
}

/** "30 Nov" — short label for chart axes */
export function formatShortDateWIB(d: Date): string {
  const p = parts(d, { day: "numeric", month: "short" });
  return `${p.day} ${p.month}`;
}

/** "YYYY-MM-DD" of the calendar day in WIB */
export function wibDateKey(d: Date): string {
  const p = parts(d, { year: "numeric", month: "2-digit", day: "2-digit" });
  return `${p.year}-${p.month}-${p.day}`;
}

export function formatDuration(sec: number): string {
  const s = Math.max(0, Math.round(Number.isFinite(sec) ? sec : 0));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const rest = s % 60;
  if (h > 0) return `${h} j ${m} mnt`;
  if (m > 0) return `${m} mnt ${rest} dtk`;
  return `${rest} dtk`;
}
