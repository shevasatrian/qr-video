export const BUCKET_SIZES = [5, 10, 15, 30, 60, 120, 300] as const;
const MAX_BUCKETS = 12;
const DEFAULT_SIZE = 60;

export function pickBucketSize(durationSec: number | null): number {
  if (durationSec === null || !Number.isFinite(durationSec) || durationSec <= 0) return DEFAULT_SIZE;
  for (const size of BUCKET_SIZES) {
    if (Math.ceil(durationSec / size) <= MAX_BUCKETS) return size;
  }
  return BUCKET_SIZES[BUCKET_SIZES.length - 1];
}

export function bucketLabel(start: number, size: number): string {
  if (size < 60) return `${start}–${start + size} dtk`;
  return `${start / 60}–${(start + size) / 60} mnt`;
}

export function histogram(
  values: number[],
  size: number,
  durationSec: number | null
): { label: string; count: number }[] {
  const maxValue = values.reduce((m, v) => Math.max(m, v), 0);
  const fromDuration = durationSec && Number.isFinite(durationSec) ? Math.ceil(durationSec / size) : 0;
  const n = Math.max(1, fromDuration, Math.ceil(maxValue / size));
  const counts = new Array<number>(n).fill(0);
  for (const v of values) {
    counts[Math.min(Math.floor(Math.max(0, v) / size), n - 1)]++;
  }
  return counts.map((count, i) => ({ label: bucketLabel(i * size, size), count }));
}
