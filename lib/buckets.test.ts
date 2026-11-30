import { describe, expect, it } from "vitest";
import { bucketLabel, histogram, pickBucketSize } from "./buckets";

describe("pickBucketSize", () => {
  it.each([
    [30, 5],
    [120, 10],
    [600, 60],
    [3600, 300],
    [7200, 300],
    [null, 60],
    [NaN, 60],
  ])("duration %s → %s", (d, size) => expect(pickBucketSize(d)).toBe(size));
});

describe("bucketLabel", () => {
  it("seconds", () => expect(bucketLabel(0, 10)).toBe("0–10 dtk"));
  it("minutes", () => expect(bucketLabel(60, 60)).toBe("1–2 mnt"));
});

describe("histogram", () => {
  it("buckets values; a full watch lands in the last bucket", () => {
    expect(histogram([0, 4.9, 5, 30], 5, 30)).toEqual([
      { label: "0–5 dtk", count: 2 },
      { label: "5–10 dtk", count: 1 },
      { label: "10–15 dtk", count: 0 },
      { label: "15–20 dtk", count: 0 },
      { label: "20–25 dtk", count: 0 },
      { label: "25–30 dtk", count: 1 },
    ]);
  });
  it("puts watch time beyond the video length in one overflow bucket", () => {
    // old 5-minute sessions after the video was replaced by a 30 s one
    const h = histogram([2, 300, 299], 5, 30);
    expect(h).toHaveLength(7);
    expect(h[6]).toEqual({ label: "> 30 dtk", count: 2 });
    expect(h[0]).toEqual({ label: "0–5 dtk", count: 1 });
  });
  it("caps the bucket count when the duration is unknown", () => {
    const h = histogram([0, 3600], 60, null);
    expect(h).toHaveLength(13);
    expect(h[12]).toEqual({ label: "> 12 mnt", count: 1 });
  });
  it("returns one empty bucket with no data", () => {
    expect(histogram([], 60, null)).toEqual([{ label: "0–1 mnt", count: 0 }]);
  });
});
