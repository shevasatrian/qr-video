import { describe, expect, it } from "vitest";
import { capList, pageSummary } from "./paging";

describe("pageSummary", () => {
  it("describes a normal page", () =>
    expect(pageSummary({ page: 1, pageSize: 50, shown: 10, total: 10 })).toBe("Menampilkan 1–10 dari 10 akses"));
  it("describes a later page", () =>
    expect(pageSummary({ page: 2, pageSize: 50, shown: 3, total: 53 })).toBe("Menampilkan 51–53 dari 53 akses"));
  it("handles a page past the end", () =>
    expect(pageSummary({ page: 99, pageSize: 50, shown: 0, total: 10 })).toBe("Halaman 99 kosong · total 10 akses"));
  it("handles no data", () => expect(pageSummary({ page: 1, pageSize: 50, shown: 0, total: 0 })).toBe("Tidak ada akses."));
});

describe("capList", () => {
  it("flags truncation when there are more rows than the limit", () =>
    expect(capList([1, 2, 3], 2)).toEqual({ rows: [1, 2], truncated: true }));
  it("does not flag a list within the limit", () =>
    expect(capList([1, 2], 2)).toEqual({ rows: [1, 2], truncated: false }));
});
