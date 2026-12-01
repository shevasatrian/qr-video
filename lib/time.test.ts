import { describe, expect, it } from "vitest";
import { formatDateTimeWIB, formatDateWIB,formatDayDateWIB, formatDuration, formatTimeWIB, wibDateKey } from "./time";

describe("WIB formatting", () => {
  const d = new Date("2026-11-30T12:42:00Z");
  it("formats day and date", () => expect(formatDayDateWIB(d)).toBe("Senin, 30 Nov 2026"));
  it("formats plain date", () => expect(formatDateWIB(d)).toBe("30 Nov 2026"));
  it("formats time", () => expect(formatTimeWIB(d)).toBe("19.42 WIB"));
  it("formats date and time", () => expect(formatDateTimeWIB(d)).toBe("Senin, 30 Nov 2026 · 19.42 WIB"));

  const late = new Date("2026-11-30T17:30:00Z"); // 00.30 WIB next day
  it("rolls over to the next WIB day", () => expect(formatDayDateWIB(late)).toBe("Selasa, 1 Des 2026"));
  it("uses the WIB date key", () => expect(wibDateKey(late)).toBe("2026-12-01"));
  it("formats midnight as 00.30", () => expect(formatTimeWIB(late)).toBe("00.30 WIB"));
});

describe("formatDuration", () => {
  it("zero", () => expect(formatDuration(0)).toBe("0 dtk"));
  it("seconds", () => expect(formatDuration(45.4)).toBe("45 dtk"));
  it("minutes and seconds", () => expect(formatDuration(65)).toBe("1 mnt 5 dtk"));
  it("hours and minutes", () => expect(formatDuration(3720)).toBe("1 j 2 mnt"));
});

describe("formatShortDateWIB", () => {
  it("formats day and short month in WIB", async () => {
    const { formatShortDateWIB } = await import("./time");
    expect(formatShortDateWIB(new Date("2026-11-30T17:30:00Z"))).toBe("1 Des");
  });
});
