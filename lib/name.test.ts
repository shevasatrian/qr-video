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
});
