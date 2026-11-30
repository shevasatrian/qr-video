import { describe, expect, it } from "vitest";
import { coveredSeconds, IntervalRecorder, maxPosition, mergeIntervals } from "./intervals";

describe("IntervalRecorder.open", () => {
  it("reports whether it actually opened, so a repeated play is not logged twice", () => {
    const r = new IntervalRecorder();
    expect(r.open(0)).toBe(true);
    expect(r.open(0.1)).toBe(false);
  });
});

describe("IntervalRecorder.closeAtLastKnown (seeking)", () => {
  it("closes at the last observed position, not the seek target", () => {
    const r = new IntervalRecorder();
    r.open(0);
    r.note(1.5);
    r.note(2);
    // on 'seeking' currentTime is already the target (e.g. 28), so it must not be used
    expect(r.closeAtLastKnown()).toEqual({ start: 0, end: 2 });
    expect(r.isActive()).toBe(false);
  });
  it("keeps real watching before a backward seek", () => {
    const r = new IntervalRecorder();
    r.open(10);
    r.note(19.5);
    expect(r.closeAtLastKnown()).toEqual({ start: 10, end: 19.5 });
  });
  it("ignores positions noted while inactive", () => {
    const r = new IntervalRecorder();
    r.note(25);
    r.open(3);
    expect(r.closeAtLastKnown()).toBeNull();
  });
});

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
