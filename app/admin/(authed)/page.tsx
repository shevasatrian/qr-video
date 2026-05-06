import Link from "next/link";
import { sql } from "@/lib/db";
import { format } from "date-fns";

export const dynamic = "force-dynamic";

type VisitorRow = {
  id: string;
  anonymous_id: string;
  first_seen_at: Date;
  last_seen_at: Date;
  country: string | null;
  city: string | null;
  device_type: string | null;
  browser: string | null;
  os: string | null;
  session_count: string;
  total_watch: string | null;
};

export default async function AdminDashboard() {
  const [stats, visitors] = await Promise.all([
    sql<{
      visitor_count: string;
      session_count: string;
      total_watch: string | null;
      completed_count: string;
    }[]>`
      select
        (select count(*) from visitors)::text  as visitor_count,
        (select count(*) from sessions)::text  as session_count,
        coalesce((select sum(total_watch_seconds) from sessions), 0)::text as total_watch,
        (select count(*) from sessions where completed)::text as completed_count
    `,
    sql<VisitorRow[]>`
      select v.id, v.anonymous_id, v.first_seen_at, v.last_seen_at,
             v.country, v.city, v.device_type, v.browser, v.os,
             coalesce(count(s.id), 0)::text as session_count,
             coalesce(sum(s.total_watch_seconds), 0)::text as total_watch
      from visitors v
      left join sessions s on s.visitor_id = v.id
      group by v.id
      order by v.last_seen_at desc
      limit 200
    `,
  ]);

  const s = stats[0];

  return (
    <div className="flex flex-col gap-6">
      <section className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <Stat label="Visitors" value={s.visitor_count} />
        <Stat label="Sessions" value={s.session_count} />
        <Stat
          label="Total watch time"
          value={formatSeconds(Number(s.total_watch ?? 0))}
        />
        <Stat label="Completed plays" value={s.completed_count} />
      </section>

      <section className="overflow-hidden rounded-lg border border-zinc-200 bg-white shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
        <table className="w-full text-sm">
          <thead className="bg-zinc-50 text-left text-xs uppercase tracking-wide text-zinc-500 dark:bg-zinc-950 dark:text-zinc-400">
            <tr>
              <th className="px-4 py-2">First seen</th>
              <th className="px-4 py-2">Last seen</th>
              <th className="px-4 py-2">Location</th>
              <th className="px-4 py-2">Device</th>
              <th className="px-4 py-2">Sessions</th>
              <th className="px-4 py-2">Watch time</th>
              <th className="px-4 py-2">Anonymous ID</th>
            </tr>
          </thead>
          <tbody>
            {visitors.length === 0 ? (
              <tr>
                <td
                  colSpan={7}
                  className="px-4 py-6 text-center text-zinc-500"
                >
                  No visitors yet.
                </td>
              </tr>
            ) : (
              visitors.map((v) => (
                <tr
                  key={v.id}
                  className="border-t border-zinc-100 hover:bg-zinc-50 dark:border-zinc-800 dark:hover:bg-zinc-800/50"
                >
                  <td className="px-4 py-2">
                    {format(v.first_seen_at, "yyyy-MM-dd HH:mm")}
                  </td>
                  <td className="px-4 py-2">
                    {format(v.last_seen_at, "yyyy-MM-dd HH:mm")}
                  </td>
                  <td className="px-4 py-2">
                    {[v.city, v.country].filter(Boolean).join(", ") || "—"}
                  </td>
                  <td className="px-4 py-2">
                    {[v.device_type, v.os, v.browser]
                      .filter(Boolean)
                      .join(" · ") || "—"}
                  </td>
                  <td className="px-4 py-2">{v.session_count}</td>
                  <td className="px-4 py-2">
                    {formatSeconds(Number(v.total_watch ?? 0))}
                  </td>
                  <td className="px-4 py-2 font-mono text-xs">
                    <Link
                      href={`/admin/visitors/${v.id}`}
                      className="text-indigo-600 hover:underline dark:text-indigo-400"
                    >
                      {v.anonymous_id.slice(0, 8)}…
                    </Link>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </section>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-zinc-200 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
      <div className="text-xs uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
        {label}
      </div>
      <div className="mt-1 text-2xl font-semibold tabular-nums">{value}</div>
    </div>
  );
}

function formatSeconds(total: number): string {
  if (!total || total <= 0) return "0s";
  const s = Math.round(total);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  if (h > 0) return `${h}h ${m}m ${sec}s`;
  if (m > 0) return `${m}m ${sec}s`;
  return `${sec}s`;
}
