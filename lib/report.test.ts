import { describe, expect, it } from "vitest";
import type { ReportRow } from "./admin-queries";
import { buildReport, reportFilename } from "./report";

const NOW = new Date("2026-12-01T03:00:00Z"); // 10.00 WIB

function row(over: Partial<ReportRow>): ReportRow {
  return {
    id: "1",
    viewer_name: "Budi",
    viewer_name_norm: "budi",
    started_at: new Date("2026-11-30T12:42:00Z"), // 19.42 WIB
    unique_watch_seconds: 65,
    max_position_sec: 60,
    video_duration_sec: 120,
    completed: false,
    device_type: "mobile",
    os: "Android",
    browser: "Chrome",
    ...over,
  };
}

const base = { range: "30d" as const, now: NOW, latestDuration: null, truncated: false };

describe("buildReport", () => {
  it("summarises accesses, unique names (case-insensitive), watch time and completions", () => {
    const rows = [
      row({ id: "1", unique_watch_seconds: 100, completed: true }),
      row({ id: "2", viewer_name: "BUDI", unique_watch_seconds: 20 }),
      row({ id: "3", viewer_name: "Sari", viewer_name_norm: "sari", unique_watch_seconds: 30 }),
    ];
    const r = buildReport(rows, base);
    expect(r.summary).toEqual([
      ["Total akses", "3"],
      ["Pengunjung unik", "2"],
      ["Total waktu tonton", "2 mnt 30 dtk"],
      ["Ditonton sampai habis", "1"],
    ]);
  });

  it("formats access rows in WIB with progress text", () => {
    const [a, b, c] = buildReport(
      [
        row({}),
        row({ id: "2", completed: true, max_position_sec: 120 }),
        row({ id: "3", video_duration_sec: null }),
      ],
      base,
    ).accessRows;
    expect(a).toMatchObject({ name: "Budi", time: "19.42 WIB", watch: "1 mnt 5 dtk", watchSec: 65, progress: "50%" });
    expect(a.day).toContain("30 Nov 2026");
    expect(b.progress).toBe("Selesai");
    expect(c.progress).toBe("—");
  });

  it("groups visitors by normalized name, newest access first, with total watch time", () => {
    const rows = [
      row({ id: "1", viewer_name: "BUDI", started_at: new Date("2026-11-30T12:00:00Z"), unique_watch_seconds: 10 }),
      row({ id: "2", viewer_name: "Sari", viewer_name_norm: "sari", started_at: new Date("2026-11-29T12:00:00Z") }),
      row({ id: "3", viewer_name: "budi", started_at: new Date("2026-11-28T12:00:00Z"), unique_watch_seconds: 5 }),
    ];
    const v = buildReport(rows, base).visitorRows;
    expect(v.map((x) => x.name)).toEqual(["BUDI", "Sari"]);
    expect(v[0]).toMatchObject({ accesses: 2, watchSec: 15 });
  });

  it("labels nameless rows and groups them together", () => {
    const r = buildReport([row({ viewer_name: null, viewer_name_norm: null })], base);
    expect(r.accessRows[0].name).toBe("(tanpa nama)");
    expect(r.visitorRows[0].name).toBe("(tanpa nama)");
  });

  it("describes period and filters", () => {
    expect(buildReport([], { ...base, range: "all" }).periodLabel).toBe("Semua waktu");
    const r = buildReport([], { ...base, range: "7d", q: "bud", nama: "sari" });
    expect(r.periodLabel).toBe("25 Nov 2026 – 1 Des 2026 (7 hari terakhir)");
    expect(r.filterLabel).toBe('Pencarian: "bud" · Pengunjung: sari');
    expect(buildReport([], base).filterLabel).toBeNull();
    const c = (from: string, to: string) => buildReport([], { ...base, custom: { from, to } }).periodLabel;
    expect(c("2026-11-25", "2026-11-25")).toBe("25 Nov 2026");
    expect(c("2026-11-25", "2026-11-27")).toBe("25 Nov 2026 – 27 Nov 2026");
  });

  it("empty data yields zero summary and no rows", () => {
    const r = buildReport([], base);
    expect(r.summary[0]).toEqual(["Total akses", "0"]);
    expect(r.accessRows).toEqual([]);
    expect(r.visitorRows).toEqual([]);
  });
});

describe("reportFilename", () => {
  it("uses the WIB date", () => {
    expect(reportFilename("xlsx", new Date("2026-11-30T20:00:00Z"))).toBe("laporan-akses-video_2026-12-01.xlsx");
  });
});
