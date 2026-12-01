import ExcelJS from "exceljs";
import type { Report } from "./report";

const BRAND = "FF0E7373";

function styleHeader(row: ExcelJS.Row) {
  row.font = { bold: true, color: { argb: "FFFFFFFF" } };
  row.fill = { type: "pattern", pattern: "solid", fgColor: { argb: BRAND } };
  row.alignment = { vertical: "middle", wrapText: true };
}

export async function buildXlsx(r: Report): Promise<Uint8Array> {
  const wb = new ExcelJS.Workbook();
  wb.creator = r.institution;

  const sum = wb.addWorksheet("Ringkasan");
  sum.columns = [{ width: 28 }, { width: 44 }];
  sum.addRow([r.institution]).font = { bold: true, color: { argb: BRAND } };
  sum.addRow([r.title]).font = { bold: true, size: 16, color: { argb: BRAND } };
  sum.addRow([]);
  sum.addRow(["Periode", r.periodLabel]);
  if (r.filterLabel) sum.addRow(["Filter", r.filterLabel]);
  sum.addRow(["Dibuat", r.generatedLabel]);
  if (r.truncated) sum.addRow(["Catatan", "Dibatasi 10.000 akses terbaru"]);
  sum.addRow([]);
  styleHeader(sum.addRow(["Ringkasan", "Nilai"]));
  for (const [label, value] of r.summary) sum.addRow([label, value]).getCell(2).alignment = { horizontal: "left" };

  const acc = wb.addWorksheet("Daftar Akses", { views: [{ state: "frozen", ySplit: 1 }] });
  acc.columns = [
    { header: "No", width: 6 },
    { header: "Nama", width: 30 },
    { header: "Hari & tanggal", width: 24 },
    { header: "Jam", width: 12 },
    { header: "Lama tonton", width: 16 },
    { header: "Lama tonton (detik)", width: 18 },
    { header: "Progres", width: 10 },
    { header: "Perangkat", width: 36 },
  ];
  styleHeader(acc.getRow(1));
  r.accessRows.forEach((a, i) => acc.addRow([i + 1, a.name, a.day, a.time, a.watch, a.watchSec, a.progress, a.device]));
  acc.autoFilter = { from: "A1", to: "H1" };

  const vis = wb.addWorksheet("Per Pengunjung", { views: [{ state: "frozen", ySplit: 1 }] });
  vis.columns = [
    { header: "No", width: 6 },
    { header: "Nama", width: 30 },
    { header: "Jumlah akses", width: 14 },
    { header: "Total lama tonton", width: 20 },
    { header: "Total lama tonton (detik)", width: 24 },
    { header: "Akses terakhir", width: 36 },
  ];
  styleHeader(vis.getRow(1));
  r.visitorRows.forEach((v, i) => vis.addRow([i + 1, v.name, v.accesses, v.watch, v.watchSec, v.last]));
  vis.autoFilter = { from: "A1", to: "F1" };

  return new Uint8Array(await wb.xlsx.writeBuffer());
}
