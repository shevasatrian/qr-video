import { describe, expect, it } from "vitest";
import { parseCustom, parseRange, periodWindow, rangeStart } from "./range";

describe("parseRange", () => {
  it("defaults to 30d", () => expect(parseRange(undefined)).toBe("30d"));
  it("accepts 1d", () => expect(parseRange("1d")).toBe("1d"));
  it("accepts 7d", () => expect(parseRange("7d")).toBe("7d"));
  it("accepts array form", () => expect(parseRange(["all"])).toBe("all"));
  it("falls back on junk", () => expect(parseRange("xyz")).toBe("30d"));
});

describe("rangeStart", () => {
  const now = new Date("2026-11-30T12:00:00Z");
  it("1d starts at WIB midnight today", () =>
    expect(rangeStart("1d", now)?.toISOString()).toBe("2026-11-29T17:00:00.000Z"));
  it("7d starts at WIB midnight 6 days ago", () =>
    expect(rangeStart("7d", now)?.toISOString()).toBe("2026-11-23T17:00:00.000Z"));
  it("30d starts at WIB midnight 29 days ago", () =>
    expect(rangeStart("30d", now)?.toISOString()).toBe("2026-10-31T17:00:00.000Z"));
  it("all has no start", () => expect(rangeStart("all", now)).toBeNull());
});

describe("parseCustom", () => {
  it("none without dari", () => expect(parseCustom(undefined, "2026-11-30")).toBeNull());
  it("rejects bad/impossible dates", () => {
    expect(parseCustom("2026-02-31", undefined)).toBeNull();
    expect(parseCustom("abc", undefined)).toBeNull();
  });
  it("single day when sampai missing", () =>
    expect(parseCustom("2026-11-30", undefined)).toEqual({ from: "2026-11-30", to: "2026-11-30" }));
  it("swaps reversed", () =>
    expect(parseCustom("2026-11-30", "2026-11-01")).toEqual({ from: "2026-11-01", to: "2026-11-30" }));
});

describe("periodWindow", () => {
  it("custom is WIB midnight to next midnight (exclusive)", () => {
    const w = periodWindow("30d", { from: "2026-11-01", to: "2026-11-02" }, new Date());
    expect(w.start?.toISOString()).toBe("2026-10-31T17:00:00.000Z");
    expect(w.end?.toISOString()).toBe("2026-11-02T17:00:00.000Z");
  });
  it("no custom falls back to range", () =>
    expect(periodWindow("all", null, new Date())).toEqual({ start: null, end: null }));
});
