import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import BarChart from "./BarChart";

describe("BarChart", () => {
  it("renders all-zero data without NaN/Infinity", () => {
    const zeros = Array.from({ length: 24 }, (_, h) => ({ label: String(h).padStart(2, "0"), value: 0 }));
    const html = renderToStaticMarkup(<BarChart data={zeros} ariaLabel="Akses per jam" />);
    expect(html).not.toMatch(/NaN|Infinity/);
    expect(html).toContain('role="img"');
    expect(html).toContain('aria-label="Akses per jam"');
  });
  it("renders empty data without NaN/Infinity", () => {
    expect(renderToStaticMarkup(<BarChart data={[]} ariaLabel="x" />)).not.toMatch(/NaN|Infinity/);
  });
  it("prints the value above a non-zero bar", () => {
    const html = renderToStaticMarkup(
      <BarChart data={[{ label: "a", value: 3 }, { label: "b", value: 0 }]} ariaLabel="x" />
    );
    expect(html).toContain(">3<");
    expect(html).toContain("height:100%");
  });
  it("can hide bar values when bars are too narrow", () => {
    const html = renderToStaticMarkup(
      <BarChart data={[{ label: "a", value: 3 }]} ariaLabel="x" showValues={false} />
    );
    expect(html).not.toContain(">3<");
  });
  it("starts time-series charts scrolled to the newest (right) end", () => {
    const html = renderToStaticMarkup(<BarChart data={[{ label: "a", value: 1 }]} ariaLabel="x" startAtEnd />);
    expect(html).toContain("flex-row-reverse");
  });
  it("starts other charts at the left edge", () => {
    const html = renderToStaticMarkup(<BarChart data={[{ label: "a", value: 1 }]} ariaLabel="x" />);
    expect(html).not.toContain("flex-row-reverse");
  });
  it("only prints every Nth axis label", () => {
    const data = ["a", "b", "c", "d"].map((label) => ({ label, value: 1 }));
    const html = renderToStaticMarkup(<BarChart data={data} ariaLabel="x" labelEvery={2} />);
    expect(html).toContain(">a<");
    expect(html).not.toContain(">b<");
    expect(html).toContain(">c<");
  });
});
