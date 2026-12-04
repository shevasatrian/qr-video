import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import Slides from "./Slides";

describe("Slides", () => {
  it("starts on the first of four slides, with previous disabled", () => {
    const html = renderToStaticMarkup(<Slides />);
    expect(html).toContain("slide-1.jpg");
    expect(html).toContain("1 / 4");
    expect(html).toMatch(/disabled=""[^>]*>← Sebelumnya/);
  });
});
