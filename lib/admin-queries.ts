import { sql } from "./db";
import { escapeLike } from "./like";
import { capList } from "./paging";
import { wibDateKey } from "./time";

const TZ = "Asia/Jakarta";

function since(start: Date | null, end: Date | null = null) {
  return sql`${start ? sql`started_at >= ${start}` : sql`true`} ${end ? sql`and started_at < ${end}` : sql``}`;
}

export type Summary = {
  accesses: number;
  uniqueVisitors: number;
  watchSeconds: number;
  completed: number;
};

export async function getSummary(start: Date | null, end: Date | null = null): Promise<Summary> {
  const [row] = await sql<Summary[]>`
    select
      count(*)::int                                  as "accesses",
      count(distinct viewer_name_norm)::int          as "uniqueVisitors",
      coalesce(sum(unique_watch_seconds), 0)::float8 as "watchSeconds",
      (count(*) filter (where completed))::int       as "completed"
    from sessions
    where ${since(start, end)}
  `;
  return row;
}

/** One row per WIB calendar day from the range start (or first access) to today, zeros included. */
export async function getDaily(start: Date | null, now: Date, end: Date | null = null): Promise<{ day: string; count: number }[]> {
  const today = wibDateKey(end ? new Date(end.getTime() - 1) : now);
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
      where ${since(start, end)}
      group by 1
    )
    select to_char(days.d, 'YYYY-MM-DD') as day, coalesce(hits.n, 0)::int as count
    from days left join hits on hits.d = days.d
    order by days.d
  `;
}

/** 24 buckets (00–23 WIB). */
export async function getHourly(start: Date | null, end: Date | null = null): Promise<number[]> {
  const rows = await sql<{ h: number; n: number }[]>`
    select extract(hour from started_at at time zone ${TZ})::int as h, count(*)::int as n
    from sessions
    where ${since(start, end)}
    group by 1
  `;
  const out = new Array<number>(24).fill(0);
  for (const r of rows) out[r.h] = r.n;
  return out;
}

export async function getWatchValues(start: Date | null, end: Date | null = null): Promise<number[]> {
  const rows = await sql<{ v: number }[]>`
    select unique_watch_seconds::float8 as v from sessions where ${since(start, end)}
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

export type AccessRow = {
  id: string;
  viewer_name: string | null;
  started_at: Date;
  unique_watch_seconds: number;
  max_position_sec: number;
  video_duration_sec: number | null;
  completed: boolean;
  device_type: string | null;
  os: string | null;
  browser: string | null;
};

export const ACCESS_PAGE_SIZE = 50;

function accessFilter({ start, end = null, q, nama }: { start: Date | null; end?: Date | null; q?: string; nama?: string }) {
  return sql`
    ${since(start, end)}
    ${q ? sql`and s.viewer_name ilike ${"%" + escapeLike(q) + "%"}` : sql``}
    ${nama ? sql`and s.viewer_name_norm = ${nama}` : sql``}
  `;
}

export async function getAccessList(opts: {
  start: Date | null;
  end?: Date | null;
  q?: string;
  nama?: string;
  page: number;
}): Promise<{ rows: AccessRow[]; total: number }> {
  const where = accessFilter(opts);
  const offset = (Math.max(1, opts.page) - 1) * ACCESS_PAGE_SIZE;
  const [rows, [count]] = await Promise.all([
    sql<AccessRow[]>`
      select s.id, s.viewer_name, s.started_at,
             s.unique_watch_seconds::float8 as unique_watch_seconds,
             s.max_position_sec::float8     as max_position_sec,
             s.video_duration_sec::float8   as video_duration_sec,
             s.completed, v.device_type, v.os, v.browser
      from sessions s join visitors v on v.id = s.visitor_id
      where ${where}
      order by s.started_at desc
      limit ${ACCESS_PAGE_SIZE} offset ${offset}
    `,
    sql<{ total: number }[]>`
      select count(*)::int as total from sessions s where ${where}
    `,
  ]);
  return { rows, total: count.total };
}

export type ReportRow = AccessRow & { viewer_name_norm: string | null };

export const REPORT_ROW_LIMIT = 10000;

/** Every access matching the filters (no paging), newest first, for downloadable reports. */
export async function getReportRows(opts: {
  start: Date | null;
  end?: Date | null;
  q?: string;
  nama?: string;
}): Promise<{ rows: ReportRow[]; truncated: boolean }> {
  const rows = await sql<ReportRow[]>`
    select s.id, s.viewer_name, s.viewer_name_norm, s.started_at,
           s.unique_watch_seconds::float8 as unique_watch_seconds,
           s.max_position_sec::float8     as max_position_sec,
           s.video_duration_sec::float8   as video_duration_sec,
           s.completed, v.device_type, v.os, v.browser
    from sessions s join visitors v on v.id = s.visitor_id
    where ${accessFilter(opts)}
    order by s.started_at desc
    limit ${REPORT_ROW_LIMIT + 1}
  `;
  return capList(rows, REPORT_ROW_LIMIT);
}

export type AccessDetail = AccessRow & {
  country: string | null;
  city: string | null;
  language: string | null;
  timezone: string | null;
  screen_w: number | null;
  screen_h: number | null;
  intervals: { start: number; end: number }[];
};

export async function getAccess(id: string): Promise<AccessDetail | null> {
  const [row] = await sql<Omit<AccessDetail, "intervals">[]>`
    select s.id, s.viewer_name, s.started_at,
           s.unique_watch_seconds::float8 as unique_watch_seconds,
           s.max_position_sec::float8     as max_position_sec,
           s.video_duration_sec::float8   as video_duration_sec,
           s.completed, v.device_type, v.os, v.browser,
           v.country, v.city, v.language, v.timezone, v.screen_w, v.screen_h
    from sessions s join visitors v on v.id = s.visitor_id
    where s.id = ${id}
  `;
  if (!row) return null;
  const intervals = await sql<{ start: number; end: number }[]>`
    select start_sec::float8 as start, end_sec::float8 as end
    from watch_intervals where session_id = ${id}
    order by start_sec
  `;
  return { ...row, intervals };
}

/** Overwrites the name of one access. Returns the number of rows changed (0 = no such access). */
export async function renameAccess(id: string, nama: string): Promise<number> {
  const res = await sql`update sessions set viewer_name = ${nama} where id = ${id}`;
  return res.count;
}

/**
 * Overwrites the name of every access under `norm`. If other accesses already use the new name,
 * nothing changes unless `gabung` is set: `existing` is how many there are. Merging cannot be undone.
 */
export async function renameVisitor(
  norm: string,
  nama: string,
  gabung: boolean
): Promise<{ updated: number; existing: number }> {
  return sql.begin(async (tx) => {
    const [found] = await tx<{ own: number; existing: number }[]>`
      select (count(*) filter (where viewer_name_norm = ${norm}))::int  as own,
             (count(*) filter (where viewer_name_norm <> ${norm}))::int as existing
      from sessions
      where viewer_name_norm = ${norm} or viewer_name_norm = lower(${nama})
    `;
    if (found.own === 0) return { updated: 0, existing: 0 };
    if (found.existing > 0 && !gabung) return { updated: 0, existing: found.existing };
    const res = await tx`update sessions set viewer_name = ${nama} where viewer_name_norm = ${norm}`;
    return { updated: res.count, existing: found.existing };
  });
}

export type VisitorByName = {
  norm: string;
  name: string;
  accesses: number;
  watchSeconds: number;
  lastAccess: Date;
};

export const VISITOR_LIST_LIMIT = 500;

/** Sessions grouped by normalized name (case-insensitive), newest activity first. */
export async function getVisitorsByName(q?: string): Promise<{ rows: VisitorByName[]; truncated: boolean }> {
  const rows = await sql<VisitorByName[]>`
    select viewer_name_norm                                      as "norm",
           (array_agg(viewer_name order by started_at desc))[1]  as "name",
           count(*)::int                                         as "accesses",
           coalesce(sum(unique_watch_seconds), 0)::float8        as "watchSeconds",
           max(started_at)                                       as "lastAccess"
    from sessions
    where viewer_name_norm is not null
      ${q ? sql`and viewer_name ilike ${"%" + escapeLike(q) + "%"}` : sql``}
    group by viewer_name_norm
    order by max(started_at) desc
    limit ${VISITOR_LIST_LIMIT + 1}
  `;
  return capList(rows, VISITOR_LIST_LIMIT);
}
