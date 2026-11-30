import { describe, expect, it } from "vitest";
import { coveredSeconds, maxPosition, mergeIntervals } from "./intervals";

describe("mergeIntervals", () => {
  it("sorts and merges overlapping intervals", () => {
    expect(
      mergeIntervals([
        { start: 10, end: 20 },
        { start: 0, end: 5 },
        { start: 15, end: 25 },
      ])
    ).toEqual([
      { start: 0, end: 5 },
      { start: 10, end: 25 },
    ]);
  });
  it("merges touching intervals", () => {
    expect(mergeIntervals([{ start: 0, end: 5 }, { start: 5, end: 8 }])).toEqual([{ start: 0, end: 8 }]);
  });
  it("returns empty for empty input", () => {
    expect(mergeIntervals([])).toEqual([]);
  });
});

describe("coveredSeconds", () => {
  it("does not double count rewatched parts", () => {
    expect(
      coveredSeconds([
        { start: 0, end: 10 },
        { start: 0, end: 10 },
        { start: 5, end: 12 },
      ])
    ).toBe(12);
  });
  it("rounds to 2 decimals", () => {
    expect(coveredSeconds([{ start: 0.1, end: 0.2 }, { start: 1, end: 1.33 }])).toBe(0.43);
  });
});

describe("maxPosition", () => {
  it("returns the furthest end", () => {
    expect(maxPosition([{ start: 0, end: 7 }, { start: 3, end: 29.5 }])).toBe(29.5);
  });
  it("returns 0 when empty", () => {
    expect(maxPosition([])).toBe(0);
  });
});
