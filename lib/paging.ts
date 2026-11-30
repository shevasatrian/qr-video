export function pageSummary({
  page,
  pageSize,
  shown,
  total,
}: {
  page: number;
  pageSize: number;
  shown: number;
  total: number;
}): string {
  if (total === 0) return "Tidak ada akses.";
  if (shown === 0) return `Halaman ${page} kosong · total ${total} akses`;
  const from = (page - 1) * pageSize + 1;
  return `Menampilkan ${from}–${from + shown - 1} dari ${total} akses`;
}

/** Callers fetch limit + 1 rows; the extra row only signals that the list was cut. */
export function capList<T>(rows: T[], limit: number): { rows: T[]; truncated: boolean } {
  return { rows: rows.slice(0, limit), truncated: rows.length > limit };
}
