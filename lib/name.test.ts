import { describe, expect, it } from "vitest";
import { isValidName, normalizeName } from "./name";

describe("normalizeName", () => {
  it("trims and collapses spaces", () => {
    expect(normalizeName("  Budi   Santoso ")).toBe("Budi Santoso");
  });
  it("collapses tabs and newlines", () => {
    expect(normalizeName("Siti\t\nAminah")).toBe("Siti Aminah");
  });
});

describe("isValidName", () => {
  it("rejects whitespace only", () => expect(isValidName("   ")).toBe(false));
  it("rejects 1 char", () => expect(isValidName("A")).toBe(false));
  it("accepts 2 chars", () => expect(isValidName("Al")).toBe(true));
  it("accepts 80 chars", () => expect(isValidName("x".repeat(80))).toBe(true));
  it("rejects 81 chars", () => expect(isValidName("x".repeat(81))).toBe(false));
  it("accepts emoji", () => expect(isValidName("Dewi 😊")).toBe(true));
  it("counts characters, not UTF-16 units: one emoji is too short", () =>
    expect(isValidName("😊")).toBe(false));
  it("counts characters for the maximum too", () => {
    expect(isValidName("😊".repeat(80))).toBe(true);
    expect(isValidName("😊".repeat(81))).toBe(false);
  });
  it("rejects a name made only of invisible characters", () =>
    expect(isValidName("​​⁠")).toBe(false));
});

describe("normalizeName strips invisible and control characters", () => {
  it("removes zero-width characters", () => expect(normalizeName("Bu​di﻿")).toBe("Budi"));
  it("removes NUL and other control characters", () => expect(normalizeName("Bu\u0000di\u0007")).toBe("Budi"));
});
