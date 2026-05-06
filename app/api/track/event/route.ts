import { NextResponse } from "next/server";
import { z } from "zod";
import { sql } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const IntervalSchema = z.object({
  start: z.number().min(0).max(36000),
  end: z.number().min(0).max(36000),
});

const EventSchema = z.object({
  kind: z.enum([
    "play",
    "pause",
    "seek",
    "ended",
    "visibility_hidden",
    "beforeunload",
  ]),
  at: z.number().min(0).max(36000),
});

const Body = z.object({
  session_id: z.string().uuid(),
  intervals: z.array(IntervalSchema).max(500).default([]),
  events: z.array(EventSchema).max(500).default([]),
});

export async function POST(req: Request) {
  let raw: unknown;
  try {
    const text = await req.text();
    raw = text ? JSON.parse(text) : null;
  } catch {
    return NextResponse.json({ error: "invalid_json" }, { status: 400 });
  }
  const parsed = Body.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json({ error: "invalid_body" }, { status: 400 });
  }
  const { session_id, intervals, events } = parsed.data;

  const validIntervals = intervals.filter((i) => i.end >= i.start);

  await sql.begin(async (tx) => {
    const sessionRows = await tx<{ id: string }[]>`
      select id from sessions where id = ${session_id}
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

    const ended = events.some((e) => e.kind === "ended");

    await tx`
      update sessions set
        total_watch_seconds = coalesce((
          select sum(end_sec - start_sec)::numeric(10,2)
          from watch_intervals
          where session_id = ${session_id}
        ), 0),
        completed = ${ended} or completed,
        ended_at  = case when ${ended} then now() else ended_at end
      where id = ${session_id}
    `;
  });

  return NextResponse.json({ ok: true });
}
