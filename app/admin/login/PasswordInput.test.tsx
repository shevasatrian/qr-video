import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import PasswordInput from "./PasswordInput";

describe("PasswordInput", () => {
  it("hides the password by default and offers a non-submitting eye button", () => {
    const html = renderToStaticMarkup(<PasswordInput invalid={false} />);
    expect(html).toContain('type="password"');
    expect(html).toContain('name="password"');
    expect(html).toMatch(/<button type="button"[^>]*aria-label="Tampilkan kata sandi"/);
  });
});
