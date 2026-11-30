import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import NameForm from "./NameForm";

describe("NameForm", () => {
  it("tells visitors their name is recorded before they submit it", () => {
    const html = renderToStaticMarkup(<NameForm onSubmit={() => {}} />);
    expect(html).toMatch(/Nama Anda dicatat/);
  });
});
