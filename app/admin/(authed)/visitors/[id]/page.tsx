import Link from "next/link";
import { notFound } from "next/navigation";
import { sql } from "@/lib/db";
import { format } from "date-fns";

export const dynamic = "force-dynamic";

type Visitor = {
  id: string;
  anonymous_id: string;
  first_seen_at: Date;
  last_seen_at: Date;
  country: string | null;
  city: string | null;
  device_type: string | null;
  browser: string | null;
  os: string | null;
  language: string | null;
  timezone: string | null;
  screen_w: number | null;
  screen_h: number | null;
};

type SessionRow = {
  id: string;
  started_at: Date;
  ended_at: Date | null;
  referrer: string | null;
  user_agent: string | null;
  total_watch_seconds: string;
  completed: boolean;
};

type IntervalRow = {
  session_id: string;
  start_sec: string;
  end_sec: string;
};

type Params = Promise<{ id: string }>;

const TIMELINE_WIDTH = 720;
const TIMELINE_HEIGHT = 28;

export default async function VisitorDetail({ params }: { params: Params }) {
  const { id } = await params;

  const [visitorRows, sessions] = await Promise.all([
    sql<Visitor[]>`select * from visitors where id = ${id}`,
    sql<SessionRow[]>`
      select id, started_at, ended_at, referrer, user_agent,
             total_watch_seconds::text, completed
      from sessions
      where visitor_id = ${id}
      order by started_at desc
    `,
  ]);

  const visitor = visitorRows[0];
  if (!visitor) notFound();

  const sessionIds = sessions.map((s) => s.id);
  const intervals =
    sessionIds.length === 0
      ? []
      : await sql<IntervalRow[]>`
          select session_id, start_sec::text, end_sec::text
          from watch_intervals
          where session_id in ${sql(sessionIds)}
          order by start_sec asc
        `;

  const intervalsBySession = new Map<string, IntervalRow[]>();
  for (const row of intervals) {
    const list = intervalsBySession.get(row.session_id) ?? [];
    list.push(row);
    intervalsBySession.set(row.session_id, list);
  }

  const maxSec = Math.max(
    1,
    ...intervals.map((i) => Number(i.end_sec)),
    ...sessions.map((s) => Number(s.total_watch_seconds))
  );

  return (
    <div className="flex flex-col gap-6">
      <div>
        <Link
          href="/admin"
          className="text-sm text-indigo-600 hover:underline dark:text-indigo-400"
        >
          ← Back to all visitors
        </Link>
      </div>

      <section className="rounded-lg border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
        <h2 className="mb-3 text-base font-semibold">Visitor</h2>
        <dl className="grid grid-cols-2 gap-x-6 gap-y-2 text-sm sm:grid-cols-3">
          <Field label="Anonymous ID" value={visitor.anonymous_id} mono />
          <Field
            label="First seen"
            value={format(visitor.first_seen_at, "yyyy-MM-dd HH:mm:ss")}
          />
          <Field
            label="Last seen"
            value={format(visitor.last_seen_at, "yyyy-MM-dd HH:mm:ss")}
          />
          <Field
            label="Location"
            value={
              [visitor.city, visitor.country].filter(Boolean).join(", ") || "—"
            }
          />
          <Field label="Device" value={visitor.device_type ?? "—"} />
          <Field label="OS" value={visitor.os ?? "—"} />
          <Field label="Browser" value={visitor.browser ?? "—"} />
          <Field label="Language" value={visitor.language ?? "—"} />
          <Field label="Timezone" value={visitor.timezone ?? "—"} />
          <Field
            label="Screen"
            value={
              visitor.screen_w && visitor.screen_h
                ? `${visitor.screen_w}×${visitor.screen_h}`
                : "—"
            }
          />
        </dl>
      </section>

      <section className="flex flex-col gap-4">
        <h2 className="text-base font-semibold">Sessions ({sessions.length})</h2>
        {sessions.length === 0 ? (
          <p className="text-sm text-zinc-500">No sessions yet.</p>
        ) : (
          sessions.map((s) => {
            const sessionIntervals = intervalsBySession.get(s.id) ?? [];
            return (
              <div
                key={s.id}
                className="rounded-lg border border-zinc-200 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-900"
              >
                <div className="mb-3 flex flex-wrap items-baseline gap-x-6 gap-y-1 text-sm">
                  <span>
                    <strong>Started:</strong>{" "}
                    {format(s.started_at, "yyyy-MM-dd HH:mm:ss")}
                  </span>
                  <span>
                    <strong>Watched:</strong>{" "}
                    {Number(s.total_watch_seconds).toFixed(1)}s
                  </span>
                  <span>
                    <strong>Status:</strong>{" "}
                    {s.completed ? (
                      <span className="text-emerald-600 dark:text-emerald-400">
                        completed
                      </span>
                    ) : (
                      "in progress"
                    )}
                  </span>
                  <span className="font-mono text-xs text-zinc-500">
                    {s.id.slice(0, 8)}…
                  </span>
                </div>

                <Timeline
                  intervals={sessionIntervals}
                  maxSec={maxSec}
                />

                {sessionIntervals.length > 0 ? (
                  <details className="mt-2 text-xs">
                    <summary className="cursor-pointer text-zinc-500">
                      Watched ranges ({sessionIntervals.length})
                    </summary>
                    <ul className="mt-1 list-disc pl-5 font-mono text-zinc-600 dark:text-zinc-400">
                      {sessionIntervals.map((i, idx) => (
                        <li key={idx}>
                          {Number(i.start_sec).toFixed(2)}s →{" "}
                          {Number(i.end_sec).toFixed(2)}s
                        </li>
                      ))}
                    </ul>
                  </details>
                ) : null}
              </div>
            );
          })
        )}
      </section>
    </div>
  );
}

function Field({
  label,
  value,
  mono,
}: {
  label: string;
  value: string;
  mono?: boolean;
}) {
  return (
    <div>
      <dt className="text-xs uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
        {label}
      </dt>
      <dd className={mono ? "font-mono text-xs break-all" : "text-sm"}>
        {value}
      </dd>
    </div>
  );
}

function Timeline({
  intervals,
  maxSec,
}: {
  intervals: IntervalRow[];
  maxSec: number;
}) {
  const scale = TIMELINE_WIDTH / maxSec;
  return (
    <div className="overflow-x-auto">
      <svg
        width={TIMELINE_WIDTH}
        height={TIMELINE_HEIGHT}
        role="img"
        aria-label="Watched intervals"
      >
        <rect
          x={0}
          y={0}
          width={TIMELINE_WIDTH}
          height={TIMELINE_HEIGHT}
          className="fill-zinc-200 dark:fill-zinc-800"
        />
        {intervals.map((i, idx) => {
          const start = Number(i.start_sec);
          const end = Number(i.end_sec);
          const x = start * scale;
          const w = Math.max(1, (end - start) * scale);
          return (
            <rect
              key={idx}
              x={x}
              y={0}
              width={w}
              height={TIMELINE_HEIGHT}
              className="fill-indigo-500/80"
            />
          );
        })}
        <text
          x={4}
          y={TIMELINE_HEIGHT - 6}
          className="fill-zinc-700 dark:fill-zinc-300 text-[10px]"
        >
          0s
        </text>
        <text
          x={TIMELINE_WIDTH - 4}
          y={TIMELINE_HEIGHT - 6}
          textAnchor="end"
          className="fill-zinc-700 dark:fill-zinc-300 text-[10px]"
        >
          {Math.ceil(maxSec)}s
        </text>
      </svg>
    </div>
  );
}
