import { sql } from "./db";
import { wibDateKey } from "./time";

const TZ = "Asia/Jakarta";

function since(start: Date | null) {
  return start ? sql`started_at >= ${start}` : sql`true`;
}

export type Summary = {
  accesses: number;
  uniqueVisitors: number;
  watchSeconds: number;
  completed: number;
};

export async function getSummary(start: Date | null): Promise<Summary> {
  const [row] = await sql<Summary[]>`
    select
      count(*)::int                                  as "accesses",
      count(distinct viewer_name_norm)::int          as "uniqueVisitors",
      coalesce(sum(unique_watch_seconds), 0)::float8 as "watchSeconds",
      (count(*) filter (where completed))::int       as "completed"
    from sessions
    where ${since(start)}
  `;
  return row;
}

/** One row per WIB calendar day from the range start (or first access) to today, zeros included. */
export async function getDaily(start: Date | null, now: Date): Promise<{ day: string; count: number }[]> {
  const today = wibDateKey(now);
  let first = start ? wibDateKey(start) : null;
  if (!first) {
    const [row] = await sql<{ first: string | null }[]>`
      select to_char(min((started_at at time zone ${TZ})::date), 'YYYY-MM-DD') as first from sessions
    `;
    first = row.first ?? today;
  }
  return sql<{ day: string; count: number }[]>`
    with days as (
      select generate_series(${first}::date, ${today}::date, interval '1 day')::date as d
    ),
    hits as (
      select (started_at at time zone ${TZ})::date as d, count(*)::int as n
      from sessions
      where ${since(start)}
      group by 1
    )
    select to_char(days.d, 'YYYY-MM-DD') as day, coalesce(hits.n, 0)::int as count
    from days left join hits on hits.d = days.d
    order by days.d
  `;
}

/** 24 buckets (00–23 WIB). */
export async function getHourly(start: Date | null): Promise<number[]> {
  const rows = await sql<{ h: number; n: number }[]>`
    select extract(hour from started_at at time zone ${TZ})::int as h, count(*)::int as n
    from sessions
    where ${since(start)}
    group by 1
  `;
  const out = new Array<number>(24).fill(0);
  for (const r of rows) out[r.h] = r.n;
  return out;
}

export async function getWatchValues(start: Date | null): Promise<number[]> {
  const rows = await sql<{ v: number }[]>`
    select unique_watch_seconds::float8 as v from sessions where ${since(start)}
  `;
  return rows.map((r) => r.v);
}

export async function getLatestDuration(): Promise<number | null> {
  const [row] = await sql<{ d: number }[]>`
    select video_duration_sec::float8 as d
    from sessions
    where video_duration_sec is not null
    order by started_at desc
    limit 1
  `;
  return row?.d ?? null;
}
