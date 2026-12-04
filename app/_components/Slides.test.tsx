import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import Slides from "./Slides";

describe("Slides", () => {
  it("starts on the first of four slides, auto-playing with manual and pause buttons", () => {
    const html = renderToStaticMarkup(<Slides />);
    expect(html).toContain("slide-1.jpg");
    expect(html).toContain("1 / 4");
    expect(html).toContain("← Sebelumnya");
    expect(html).toContain("Berikutnya →");
    expect(html).toContain("Jeda geser otomatis");
    // Auto-slide wraps around, so neither button is ever disabled.
    expect(html).not.toContain("disabled=");
  });
});
