import { describe, expect, it } from "vitest";
import { buildReport } from "./report";
import { buildPdf } from "./report-pdf";
import { buildXlsx } from "./report-xlsx";

const rows = Array.from({ length: 120 }, (_, i) => ({
  id: String(i),
  viewer_name: i === 0 ? '=HYPERLINK("http://x","klik")' : `Pengunjung ${i}`,
  viewer_name_norm: `p${i}`,
  started_at: new Date(Date.UTC(2026, 10, 30, 12, i % 60)),
  unique_watch_seconds: 30 + i,
  max_position_sec: 40,
  video_duration_sec: 120,
  completed: i % 5 === 0,
  device_type: "mobile",
  os: "Android",
  browser: "Chrome",
}));
const opts = { range: "30d" as const, now: new Date("2026-12-01T03:00:00Z"), latestDuration: 120, truncated: false };

describe("report files", () => {
  it("builds a multi-page PDF", () => {
    const pdf = buildPdf(buildReport(rows, opts));
    expect(new TextDecoder().decode(pdf.slice(0, 5))).toBe("%PDF-");
    expect(pdf.length).toBeGreaterThan(5000);
  });

  it("builds a PDF for empty data", () => {
    expect(buildPdf(buildReport([], opts)).length).toBeGreaterThan(1000);
  });

  it("builds an XLSX with three sheets; names stay text, never formulas", async () => {
    const bytes = await buildXlsx(buildReport(rows, opts));
    expect(new TextDecoder().decode(bytes.slice(0, 2))).toBe("PK");
    const { default: ExcelJS } = await import("exceljs");
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(bytes as unknown as ArrayBuffer);
    expect(wb.worksheets.map((s) => s.name)).toEqual(["Ringkasan", "Daftar Akses", "Per Pengunjung"]);
    const ws = wb.getWorksheet("Daftar Akses")!;
    expect(ws.rowCount).toBe(121);
    expect(ws.getCell("B2").type).toBe(ExcelJS.ValueType.String);
    expect(ws.getCell("B2").value).toBe('=HYPERLINK("http://x","klik")');
  });
});
