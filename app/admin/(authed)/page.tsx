import { histogram, pickBucketSize } from "@/lib/buckets";
import {
  getDaily,
  getHourly,
  getLatestDuration,
  getSummary,
  getWatchValues,
} from "@/lib/admin-queries";
import { parseRange, rangeStart } from "@/lib/range";
import { formatDuration, formatShortDateWIB } from "@/lib/time";
import BarChart from "./_components/BarChart";
import DownloadReport from "./_components/DownloadReport";
import RangeTabs from "./_components/RangeTabs";

export const dynamic = "force-dynamic";

type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>;

export default async function AdminSummary({ searchParams }: { searchParams: SearchParams }) {
  const range = parseRange((await searchParams).range);
  const now = new Date();
  const start = rangeStart(range, now);

  const [summary, daily, hourly, watchValues, duration] = await Promise.all([
    getSummary(start),
    getDaily(start, now),
    getHourly(start),
    getWatchValues(start),
    getLatestDuration(),
  ]);

  const dailyData = daily.map((d) => ({
    label: formatShortDateWIB(new Date(`${d.day}T12:00:00+07:00`)),
    value: d.count,
  }));
  const dailyLabelEvery = dailyData.length <= 14 ? 1 : dailyData.length <= 31 ? 2 : Math.ceil(dailyData.length / 15);
  const hourlyData = hourly.map((n, h) => ({ label: String(h).padStart(2, "0"), value: n }));
  const bucketSize = pickBucketSize(duration);
  const watchData = histogram(watchValues, bucketSize, duration).map((b) => ({ label: b.label, value: b.count }));

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-lg font-semibold">Ringkasan</h1>
        <RangeTabs current={range} basePath="/admin" />
      </div>

      <DownloadReport range={range} />

      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Total akses" value={String(summary.accesses)} />
        <Stat label="Pengunjung unik" value={String(summary.uniqueVisitors)} />
        <Stat label="Total waktu tonton" value={formatDuration(summary.watchSeconds)} />
        <Stat label="Ditonton sampai habis" value={String(summary.completed)} />
      </section>

      <ChartCard title="Akses per hari" note="Tanggal dalam WIB">
        <BarChart
          data={dailyData}
          ariaLabel="Jumlah akses per hari"
          labelEvery={dailyLabelEvery}
          minBarWidth={dailyData.length <= 7 ? 40 : 18}
          showValues={dailyData.length <= 31}
          startAtEnd
        />
      </ChartCard>

      <ChartCard title="Akses per jam" note="Jam dalam WIB (00–23)">
        <BarChart data={hourlyData} ariaLabel="Jumlah akses per jam" labelEvery={3} minBarWidth={12} />
      </ChartCard>

      <ChartCard
        title="Sebaran lama tonton"
        note={
          duration
            ? `Jumlah akses per kelompok lama tonton · durasi video ${formatDuration(duration)}`
            : "Jumlah akses per kelompok lama tonton"
        }
      >
        <BarChart data={watchData} ariaLabel="Sebaran lama tonton" minBarWidth={58} />
      </ChartCard>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-zinc-200 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
      <div className="text-xs font-medium uppercase tracking-wide text-zinc-500 dark:text-zinc-400">{label}</div>
      <div className="mt-1 text-xl font-semibold tabular-nums sm:text-2xl">{value}</div>
    </div>
  );
}

function ChartCard({ title, note, children }: { title: string; note?: string; children: React.ReactNode }) {
  return (
    <section className="rounded-xl border border-zinc-200 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
      <h2 className="text-sm font-semibold">{title}</h2>
      {note ? <p className="mb-3 text-xs text-zinc-500 dark:text-zinc-400">{note}</p> : null}
      {children}
    </section>
  );
}
