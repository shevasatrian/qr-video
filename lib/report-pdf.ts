import { jsPDF } from "jspdf";
import { autoTable } from "jspdf-autotable";
import type { Report } from "./report";

const BRAND: [number, number, number] = [14, 115, 115]; // brand-dark
const BRAND_LIGHT: [number, number, number] = [230, 246, 246];
const MARGIN = 14;

export function buildPdf(r: Report): Uint8Array {
  const doc = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });
  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();

  doc.setFont("helvetica", "normal").setFontSize(10).setTextColor(90);
  doc.text(r.institution.toUpperCase(), MARGIN, 16);
  doc.setFont("helvetica", "bold").setFontSize(18).setTextColor(...BRAND);
  doc.text(r.title, MARGIN, 24);
  doc.setDrawColor(...BRAND).setLineWidth(0.6).line(MARGIN, 27, pageW - MARGIN, 27);

  doc.setFont("helvetica", "normal").setFontSize(10).setTextColor(40);
  const meta = [`Periode: ${r.periodLabel}`, ...(r.filterLabel ? [`Filter: ${r.filterLabel}`] : []), `Dibuat: ${r.generatedLabel}`];
  meta.forEach((line, i) => doc.text(line, MARGIN, 33 + i * 5));
  let y = 33 + meta.length * 5 + 2;

  const head = { fillColor: BRAND, textColor: 255, fontStyle: "bold" as const };
  const section = (title: string) => {
    doc.setFont("helvetica", "bold").setFontSize(12).setTextColor(...BRAND);
    doc.text(title, MARGIN, y);
    y += 2;
  };
  const after = () => {
    y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 8;
  };
  const common = { margin: { left: MARGIN, right: MARGIN, bottom: 14 }, styles: { fontSize: 9, cellPadding: 2 }, headStyles: head };

  section("Ringkasan");
  autoTable(doc, {
    ...common,
    startY: y,
    head: [r.summary.map(([label]) => label)],
    body: [r.summary.map(([, value]) => value)],
    bodyStyles: { fontSize: 13, fontStyle: "bold", halign: "center", fillColor: BRAND_LIGHT },
    headStyles: { ...head, halign: "center" },
  });
  after();

  const trunc = r.truncated ? " (dibatasi 10.000 akses terbaru)" : "";
  section(`Daftar Akses${trunc}`);
  autoTable(doc, {
    ...common,
    startY: y,
    head: [["No", "Nama", "Hari & tanggal", "Jam", "Lama tonton", "Progres", "Perangkat"]],
    body: r.accessRows.length
      ? r.accessRows.map((a, i) => [i + 1, a.name, a.day, a.time, a.watch, a.progress, a.device])
      : [[{ content: "Tidak ada akses pada periode ini.", colSpan: 7, styles: { halign: "center" as const } }]],
    columnStyles: { 0: { cellWidth: 12, halign: "right" } },
    alternateRowStyles: { fillColor: [247, 250, 250] },
  });
  after();

  if (r.visitorRows.length) {
    // keep the heading with its table: autotable would otherwise start the table on a fresh page
    if (y > pageH - 40) {
      doc.addPage();
      y = 20;
    }
    section("Rekap per Pengunjung");
    autoTable(doc, {
      ...common,
      startY: y,
      head: [["No", "Nama", "Jumlah akses", "Total lama tonton", "Akses terakhir"]],
      body: r.visitorRows.map((v, i) => [i + 1, v.name, v.accesses, v.watch, v.last]),
      columnStyles: { 0: { cellWidth: 12, halign: "right" }, 2: { halign: "right" } },
      alternateRowStyles: { fillColor: [247, 250, 250] },
    });
  }

  const pages = doc.getNumberOfPages();
  for (let p = 1; p <= pages; p++) {
    doc.setPage(p);
    doc.setFont("helvetica", "normal").setFontSize(8).setTextColor(120);
    doc.text(`${r.institution} · ${r.title}`, MARGIN, pageH - 8);
    doc.text(`Halaman ${p} dari ${pages}`, pageW - MARGIN, pageH - 8, { align: "right" });
  }

  return new Uint8Array(doc.output("arraybuffer"));
}
