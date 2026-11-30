import { formatDuration } from "@/lib/time";

type Props = {
  intervals: { start: number; end: number }[];
  /** Length of the timeline in seconds (video duration when known). */
  length: number;
};

export default function WatchTimeline({ intervals, length }: Props) {
  const total = Math.max(1, length);
  const pct = (v: number) => `${Math.min(100, Math.max(0, (v / total) * 100))}%`;
  return (
    <div>
      <div
        role="img"
        aria-label="Bagian video yang ditonton"
        className="relative h-7 overflow-hidden rounded-md bg-zinc-200 dark:bg-zinc-800"
      >
        {intervals.map((i, idx) => (
          <div
            key={idx}
            className="absolute inset-y-0 bg-brand/85"
            style={{ left: pct(i.start), width: pct(Math.max(i.end - i.start, total * 0.003)) }}
            title={`${i.start.toFixed(1)}–${i.end.toFixed(1)} dtk`}
          />
        ))}
      </div>
      <div className="mt-1 flex justify-between text-[11px] text-zinc-500 dark:text-zinc-400">
        <span>0 dtk</span>
        <span>{formatDuration(total)}</span>
      </div>
    </div>
  );
}
