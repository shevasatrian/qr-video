export type Interval = { start: number; end: number };

const MIN_INTERVAL_SEC = 0.25;

export class IntervalRecorder {
  private active = false;
  private startSec: number | null = null;
  private lastSec: number | null = null;

  /** Returns false when an interval was already open (nothing changed). */
  open(currentSec: number): boolean {
    if (this.active) return false;
    this.active = true;
    this.startSec = currentSec;
    this.lastSec = currentSec;
    return true;
  }

  /** Record the latest position seen while playing (call from timeupdate). */
  note(currentSec: number) {
    if (this.active) this.lastSec = currentSec;
  }

  /**
   * Close at the last position seen while playing. Use on 'seeking', where
   * video.currentTime is already the seek target, not where the viewer left.
   */
  closeAtLastKnown(): Interval | null {
    return this.close(this.lastSec ?? this.startSec ?? 0);
  }

  close(currentSec: number): Interval | null {
    if (!this.active || this.startSec === null) {
      this.reset();
      return null;
    }
    const start = Math.max(0, this.startSec);
    const end = Math.max(start, currentSec);
    this.reset();
    if (end - start < MIN_INTERVAL_SEC) return null;
    return { start: round(start), end: round(end) };
  }

  isActive() {
    return this.active;
  }

  private reset() {
    this.active = false;
    this.startSec = null;
    this.lastSec = null;
  }
}

function round(v: number) {
  return Math.round(v * 100) / 100;
}

export function mergeIntervals(list: Interval[]): Interval[] {
  const sorted = [...list].sort((a, b) => a.start - b.start);
  const out: Interval[] = [];
  for (const cur of sorted) {
    const last = out[out.length - 1];
    if (last && cur.start <= last.end) {
      last.end = Math.max(last.end, cur.end);
    } else {
      out.push({ start: cur.start, end: cur.end });
    }
  }
  return out;
}

export function coveredSeconds(list: Interval[]): number {
  return round(mergeIntervals(list).reduce((sum, i) => sum + (i.end - i.start), 0));
}

export function maxPosition(list: Interval[]): number {
  return list.reduce((max, i) => Math.max(max, i.end), 0);
}
