export type Interval = { start: number; end: number };

const MIN_INTERVAL_SEC = 0.25;

export class IntervalRecorder {
  private active = false;
  private startSec: number | null = null;

  open(currentSec: number) {
    if (this.active) return;
    this.active = true;
    this.startSec = currentSec;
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
  }
}

function round(v: number) {
  return Math.round(v * 100) / 100;
}
