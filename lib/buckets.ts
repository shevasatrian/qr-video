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

function unit(sec: number, size: number): string {
  return size < 60 ? `${sec}` : `${sec / 60}`;
}

export function bucketLabel(start: number, size: number): string {
  const suffix = size < 60 ? "dtk" : "mnt";
  return `${unit(start, size)}–${unit(start + size, size)} ${suffix}`;
}

/**
 * Regular buckets cover the video length (or, without a duration, at most
 * MAX_BUCKETS of them); anything longer goes into one "> X" overflow bucket.
 */
export function histogram(
  values: number[],
  size: number,
  durationSec: number | null
): { label: string; count: number }[] {
  const maxValue = values.reduce((m, v) => Math.max(m, v), 0);
  const hasDuration = durationSec !== null && Number.isFinite(durationSec) && durationSec > 0;
  const regular = hasDuration
    ? Math.max(1, Math.ceil(durationSec / size))
    : Math.min(MAX_BUCKETS, Math.max(1, Math.ceil(maxValue / size)));
  const edge = regular * size;

  const counts = new Array<number>(regular).fill(0);
  let overflow = 0;
  for (const v of values) {
    if (v > edge) overflow++;
    else counts[Math.min(Math.floor(Math.max(0, v) / size), regular - 1)]++;
  }

  const out = counts.map((count, i) => ({ label: bucketLabel(i * size, size), count }));
  if (overflow > 0) {
    out.push({ label: `> ${unit(edge, size)} ${size < 60 ? "dtk" : "mnt"}`, count: overflow });
  }
  return out;
}
