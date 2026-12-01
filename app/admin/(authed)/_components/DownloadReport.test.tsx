import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import DownloadReport from "./DownloadReport";

describe("DownloadReport", () => {
  it("links to both formats and keeps the active filters", () => {
    const html = renderToStaticMarkup(<DownloadReport range="7d" q="bud" nama="sari" />);
    expect(html).toContain("/admin/laporan?format=xlsx&amp;range=7d&amp;q=bud&amp;nama=sari");
    expect(html).toContain("/admin/laporan?format=pdf&amp;range=7d&amp;q=bud&amp;nama=sari");
  });

  it("omits empty filters", () => {
    const html = renderToStaticMarkup(<DownloadReport range="all" />);
    expect(html).toContain('href="/admin/laporan?format=pdf&amp;range=all"');
  });
});
