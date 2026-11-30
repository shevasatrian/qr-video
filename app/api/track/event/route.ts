import { NextResponse } from "next/server";
import { sql } from "@/lib/db";
import { coveredSeconds, maxPosition } from "@/lib/intervals";
import { EventBody } from "@/lib/schemas";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  let raw: unknown;
  try {
    const text = await req.text();
    raw = text ? JSON.parse(text) : null;
  } catch {
    return NextResponse.json({ error: "invalid_json" }, { status: 400 });
  }
  const parsed = EventBody.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json({ error: "invalid_body" }, { status: 400 });
  }
  const { session_id, intervals, events, duration } = parsed.data;

  const validIntervals = intervals.filter((i) => i.end >= i.start);

  await sql.begin(async (tx) => {
    // Lock the session row: concurrent batches for one session (e.g. the beacons sent on
    // tab close) must run one after another, or the later recompute can overwrite the
    // metrics with a stale interval set.
    const sessionRows = await tx<{ id: string }[]>`
      select id from sessions where id = ${session_id} for update
    `;
    if (sessionRows.length === 0) {
      return;
    }

    if (validIntervals.length > 0) {
      const values = validIntervals.map((i) => [session_id, i.start, i.end] as const);
      await tx`
        insert into watch_intervals (session_id, start_sec, end_sec)
        values ${tx(values)}
      `;
    }

    if (events.length > 0) {
      const evValues = events.map((e) => [session_id, e.kind, e.at] as const);
      await tx`
        insert into events (session_id, kind, at_video_sec)
        values ${tx(evValues)}
      `;
    }

    const all = await tx<{ start: number; end: number }[]>`
      select start_sec::float8 as start, end_sec::float8 as end
      from watch_intervals
      where session_id = ${session_id}
    `;
    const total = all.reduce((sum, i) => sum + (i.end - i.start), 0);
    const ended = events.some((e) => e.kind === "ended");

    await tx`
      update sessions set
        total_watch_seconds  = ${Math.round(total * 100) / 100},
        unique_watch_seconds = ${coveredSeconds(all)},
        max_position_sec     = ${maxPosition(all)},
        video_duration_sec   = nullif(greatest(coalesce(video_duration_sec, 0), ${duration ?? 0}), 0),
        completed = ${ended} or completed,
        ended_at  = case when ${ended} then now() else ended_at end
      where id = ${session_id}
    `;
  });

  return NextResponse.json({ ok: true });
}
