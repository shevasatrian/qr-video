type Datum = { label: string; value: number };

type Props = {
  data: Datum[];
  ariaLabel: string;
  /** Print every Nth axis label (1 = all). */
  labelEvery?: number;
  /** Minimum width per bar in px; wider charts scroll inside their card. */
  minBarWidth?: number;
  /** Print the value above each non-zero bar. */
  showValues?: boolean;
  /** For time series: open scrolled to the newest (rightmost) bars. */
  startAtEnd?: boolean;
};

export default function BarChart({
  data,
  ariaLabel,
  labelEvery = 1,
  minBarWidth = 28,
  showValues = true,
  startAtEnd = false,
}: Props) {
  if (data.length === 0) {
    return <p className="py-8 text-center text-sm text-zinc-500">Belum ada data.</p>;
  }
  const max = Math.max(1, ...data.map((d) => d.value));
  const minWidth = data.length * minBarWidth;
  const gap = minBarWidth < 20 ? "gap-0.5" : "gap-1";

  // row-reverse puts the scroll origin at the right edge, so charts wider than
  // the card open on the newest bars without any client JS.
  return (
    <div className={`-mx-1 flex overflow-x-auto px-1 pb-1 ${startAtEnd ? "flex-row-reverse" : ""}`}>
      <div className="flex-1" style={{ minWidth }}>
        <div role="img" aria-label={ariaLabel} className={`flex h-44 items-stretch ${gap}`}>
          {data.map((d, i) => (
            <div key={i} className="flex min-w-0 flex-1 flex-col" title={`${d.label}: ${d.value}`}>
              <span className="h-4 overflow-visible whitespace-nowrap text-center text-[10px] leading-4 tabular-nums text-zinc-600 dark:text-zinc-300">
                {showValues && d.value > 0 ? d.value : ""}
              </span>
              <div className="flex flex-1 items-end">
                <div
                  className="w-full rounded-t bg-brand"
                  style={{ height: `${(d.value / max) * 100}%`, minHeight: d.value > 0 ? 2 : 0 }}
                />
              </div>
            </div>
          ))}
        </div>
        <div className={`mt-1 flex ${gap} border-t border-zinc-200 pt-1 dark:border-zinc-700`} aria-hidden="true">
          {data.map((d, i) => (
            <span
              key={i}
              className="min-w-0 flex-1 overflow-visible whitespace-nowrap text-center text-[10px] text-zinc-500 dark:text-zinc-400"
            >
              {i % labelEvery === 0 ? d.label : ""}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
