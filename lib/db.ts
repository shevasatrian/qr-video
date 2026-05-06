import postgres from "postgres";

declare global {
  // eslint-disable-next-line no-var
  var __qr_video_sql: ReturnType<typeof postgres> | undefined;
}

const url = process.env.DATABASE_URL;
if (!url) {
  throw new Error("DATABASE_URL is not set");
}

export const sql =
  global.__qr_video_sql ??
  postgres(url, {
    prepare: false,
    ssl: "require",
    max: 5,
    idle_timeout: 20,
  });

if (process.env.NODE_ENV !== "production") {
  global.__qr_video_sql = sql;
}
