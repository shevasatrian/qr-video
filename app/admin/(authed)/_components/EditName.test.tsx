import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import EditName, { renameError } from "./EditName";

vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: () => {} }) }));

describe("EditName", () => {
  it("starts closed, with a button that names the visitor", () => {
    const html = renderToStaticMarkup(<EditName target={{ norm: "bdui" }} name="Bdui" />);
    expect(html).toContain("Edit nama");
    expect(html).toContain('aria-label="Edit nama Bdui"');
    expect(html).not.toContain("<dialog");
  });
});

describe("renameError", () => {
  it("explains an expired session", () => expect(renameError(401)).toContain("masuk lagi"));
  it("explains a missing target", () => expect(renameError(404)).toContain("tidak ditemukan"));
  it("explains an invalid name", () => expect(renameError(400)).toContain("2–80 karakter"));
  it("falls back to a retry message", () => expect(renameError(500)).toContain("Coba lagi"));
});
