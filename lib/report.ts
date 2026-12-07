import { deviceText, displayName, progressOf } from "@/app/admin/(authed)/_components/AccessBits";
import type { ReportRow } from "./admin-queries";
import { rangeStart, type Custom, type Range } from "./range";
import { formatDateWIB, formatDayDateWIB, formatDuration, formatTimeWIB, wibDateKey } from "./time";

export type ReportAccess = {
  name: string;
  day: string;
  time: string;
  watch: string;
  watchSec: number;
  progress: string;
  device: string;
};

export type ReportVisitor = {
  name: string;
  accesses: number;
  watch: string;
  watchSec: number;
  last: string;
};

export type Report = {
  title: string;
  institution: string;
  periodLabel: string;
  filterLabel: string | null;
  generatedLabel: string;
  truncated: boolean;
  summary: [label: string, value: string][];
  accessRows: ReportAccess[];
  visitorRows: ReportVisitor[];
};

export type ReportOptions = {
  range: Range;
  custom?: Custom | null;
  q?: string;
  nama?: string;
  now: Date;
  latestDuration: number | null;
  truncated: boolean;
};

const RANGE_NOTE: Record<Range, string> = { "1d": "hari ini", "7d": "7 hari terakhir", "30d": "30 hari terakhir", all: "" };

export function buildReport(rows: ReportRow[], o: ReportOptions): Report {
  const start = rangeStart(o.range, o.now);
  const day = (s: string) => formatDateWIB(new Date(`${s}T12:00:00+07:00`));
  const periodLabel = o.custom
    ? o.custom.from === o.custom.to
      ? day(o.custom.from)
      : `${day(o.custom.from)} – ${day(o.custom.to)}`
    : start
    ? `${formatDateWIB(start)} – ${formatDateWIB(o.now)} (${RANGE_NOTE[o.range]})`
    : "Semua waktu";
  const filters = [o.q ? `Pencarian: "${o.q}"` : null, o.nama ? `Pengunjung: ${o.nama}` : null].filter(Boolean);

  const groups = new Map<string, { name: string; accesses: number; watchSec: number; last: Date }>();
  let watchTotal = 0;
  let completed = 0;
  for (const r of rows) {
    watchTotal += r.unique_watch_seconds;
    if (r.completed) completed++;
    // rows arrive newest first, so the first row of a group carries its latest name and access time
    const g = groups.get(r.viewer_name_norm ?? "");
    if (g) {
      g.accesses++;
      g.watchSec += r.unique_watch_seconds;
    } else {
      groups.set(r.viewer_name_norm ?? "", {
        name: displayName(r.viewer_name),
        accesses: 1,
        watchSec: r.unique_watch_seconds,
        last: r.started_at,
      });
    }
  }

  return {
    title: "Laporan Akses Video",
    institution: "Poltekkes Kemenkes Palembang",
    periodLabel,
    filterLabel: filters.length ? filters.join(" · ") : null,
    generatedLabel: `${formatDayDateWIB(o.now)} · ${formatTimeWIB(o.now)}`,
    truncated: o.truncated,
    summary: [
      ["Total akses", String(rows.length)],
      ["Pengunjung unik", String(groups.size)],
      ["Total waktu tonton", formatDuration(watchTotal)],
      ["Ditonton sampai habis", String(completed)],
    ],
    accessRows: rows.map((r) => {
      const p = progressOf(r, o.latestDuration);
      return {
        name: displayName(r.viewer_name),
        day: formatDayDateWIB(r.started_at),
        time: formatTimeWIB(r.started_at),
        watch: formatDuration(r.unique_watch_seconds),
        watchSec: Math.round(r.unique_watch_seconds),
        progress: r.completed ? "Selesai" : p === null ? "—" : `${Math.round(p * 100)}%`,
        device: deviceText(r),
      };
    }),
    visitorRows: [...groups.values()].map((g) => ({
      name: g.name,
      accesses: g.accesses,
      watch: formatDuration(g.watchSec),
      watchSec: Math.round(g.watchSec),
      last: `${formatDayDateWIB(g.last)} · ${formatTimeWIB(g.last)}`,
    })),
  };
}

export function reportFilename(ext: "xlsx" | "pdf", now: Date): string {
  return `laporan-akses-video_${wibDateKey(now)}.${ext}`;
}
