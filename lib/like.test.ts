import { describe, expect, it } from "vitest";
import { escapeLike } from "./like";
import { isUuid } from "./ids";

describe("escapeLike", () => {
  it("escapes %, _ and backslash", () => expect(escapeLike("50%_a\\b")).toBe("50\\%\\_a\\\\b"));
  it("leaves plain text alone", () => expect(escapeLike("Budi")).toBe("Budi"));
});

describe("isUuid", () => {
  it("accepts a uuid", () => expect(isUuid("6f1c2a4e-9b7d-4c3a-8e2f-1a2b3c4d5e6f")).toBe(true));
  it("rejects junk", () => expect(isUuid("bukan-uuid")).toBe(false));
});
