import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { z } from "zod";
import { sql } from "@/lib/db";
import { parseUA } from "@/lib/ua";
import { readGeo } from "@/lib/geo";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const Body = z.object({
  anonymous_id: z.string().uuid(),
  session_id: z.string().uuid(),
  language: z.string().max(32).nullable().optional(),
  screen_w: z.number().int().min(0).max(20000).nullable().optional(),
  screen_h: z.number().int().min(0).max(20000).nullable().optional(),
  referrer: z.string().max(2048).nullable().optional(),
  timezone: z.string().max(64).nullable().optional(),
});

export async function POST(req: Request) {
  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    return NextResponse.json({ error: "invalid_json" }, { status: 400 });
  }
  const parsed = Body.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json({ error: "invalid_body" }, { status: 400 });
  }
  const body = parsed.data;

  const h = await headers();
  const userAgent = h.get("user-agent");
  const ua = parseUA(userAgent);
  const geo = readGeo(h);

  await sql.begin(async (tx) => {
    const visitorRows = await tx<{ id: string }[]>`
      insert into visitors (
        anonymous_id, country, city, browser, os, device_type,
        language, timezone, screen_w, screen_h
      ) values (
        ${body.anonymous_id}, ${geo.country}, ${geo.city}, ${ua.browser}, ${ua.os}, ${ua.deviceType},
        ${body.language ?? null}, ${body.timezone ?? null}, ${body.screen_w ?? null}, ${body.screen_h ?? null}
      )
      on conflict (anonymous_id) do update set
        last_seen_at = now(),
        country     = coalesce(excluded.country, visitors.country),
        city        = coalesce(excluded.city, visitors.city),
        browser     = coalesce(excluded.browser, visitors.browser),
        os          = coalesce(excluded.os, visitors.os),
        device_type = excluded.device_type,
        language    = coalesce(excluded.language, visitors.language),
        timezone    = coalesce(excluded.timezone, visitors.timezone),
        screen_w    = coalesce(excluded.screen_w, visitors.screen_w),
        screen_h    = coalesce(excluded.screen_h, visitors.screen_h)
      returning id
    `;
    const visitorId = visitorRows[0].id;
    await tx`
      insert into sessions (id, visitor_id, referrer, user_agent, ip_hash)
      values (${body.session_id}, ${visitorId}, ${body.referrer ?? null}, ${userAgent ?? null}, ${geo.ipHash})
      on conflict (id) do nothing
    `;
  });

  const res = NextResponse.json({ ok: true });
  const secure = req.url.startsWith("https://") ? "; Secure" : "";
  res.headers.append(
    "Set-Cookie",
    `qrv_anon_id=${body.anonymous_id}; Path=/; Max-Age=${60 * 60 * 24 * 365 * 2}; SameSite=Lax${secure}`
  );
  return res;
}
