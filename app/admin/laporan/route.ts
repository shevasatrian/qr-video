import { getLatestDuration, getReportRows } from "@/lib/admin-queries";
import { parseCustom, parseRange, periodWindow } from "@/lib/range";
import { buildReport, reportFilename } from "@/lib/report";
import { buildPdf } from "@/lib/report-pdf";
import { buildXlsx } from "@/lib/report-xlsx";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const TYPES = {
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  pdf: "application/pdf",
} as const;

function param(sp: URLSearchParams, key: string): string | undefined {
  return sp.get(key)?.trim().slice(0, 100) || undefined;
}

// Auth: /admin/:path* is guarded by proxy.ts.
export async function GET(req: Request) {
  const sp = new URL(req.url).searchParams;
  const format = sp.get("format");
  if (format !== "xlsx" && format !== "pdf") {
    return new Response("format harus xlsx atau pdf", { status: 400 });
  }

  const range = parseRange(sp.get("range") ?? undefined);
  const q = param(sp, "q");
  const nama = param(sp, "nama");
  const custom = parseCustom(param(sp, "dari"), param(sp, "sampai"));
  const now = new Date();
  const { start, end } = periodWindow(range, custom, now);

  const [{ rows, truncated }, latestDuration] = await Promise.all([
    getReportRows({ start, end, q, nama }),
    getLatestDuration(),
  ]);
  const report = buildReport(rows, { range, custom, q, nama, now, latestDuration, truncated });
  const body = format === "pdf" ? buildPdf(report) : await buildXlsx(report);

  return new Response(body as BodyInit, {
    headers: {
      "Content-Type": TYPES[format],
      "Content-Disposition": `attachment; filename="${reportFilename(format, now)}"`,
      "Cache-Control": "no-store",
    },
  });
}
