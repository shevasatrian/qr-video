// One-off: fill unique_watch_seconds / max_position_sec for sessions recorded before
// migration 0002. Only touches those derived columns. Safe to re-run.
import postgres from "postgres";
import { coveredSeconds, maxPosition } from "../lib/intervals";

async function main() {
  const sql = postgres(process.env.DATABASE_URL!, { prepare: false, ssl: "require", max: 1 });
  try {
    const rows = await sql<{ session_id: string; start: number; end: number }[]>`
      select session_id, start_sec::float8 as start, end_sec::float8 as end from watch_intervals
    `;
    const bySession = new Map<string, { start: number; end: number }[]>();
    for (const r of rows) {
      const list = bySession.get(r.session_id) ?? [];
      list.push({ start: r.start, end: r.end });
      bySession.set(r.session_id, list);
    }
    let updated = 0;
    for (const [id, list] of bySession) {
      const res = await sql`
        update sessions
        set unique_watch_seconds = ${coveredSeconds(list)}, max_position_sec = ${maxPosition(list)}
        where id = ${id}
          and (unique_watch_seconds is distinct from ${coveredSeconds(list)}
               or max_position_sec is distinct from ${maxPosition(list)})
      `;
      updated += res.count;
    }
    console.log(`sessions with intervals: ${bySession.size}, updated: ${updated}`);
  } finally {
    await sql.end();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
