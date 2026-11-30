-- Viewer name gate + per-session watch metrics. Idempotent.
-- Apply: npm run migrate -- supabase/migrations/0002_viewer_name.sql

alter table sessions add column if not exists viewer_name text;
alter table sessions add column if not exists viewer_name_norm text generated always as (lower(viewer_name)) stored;
alter table sessions add column if not exists unique_watch_seconds numeric(10,2) not null default 0;
alter table sessions add column if not exists max_position_sec numeric(8,2) not null default 0;
alter table sessions add column if not exists video_duration_sec numeric(8,2);

create index if not exists sessions_viewer_name_norm_idx on sessions(viewer_name_norm);

-- Close the Supabase REST API (anon key) over these tables. The app connects as the
-- table owner, which bypasses RLS, so no policies are needed.
alter table visitors        enable row level security;
alter table sessions        enable row level security;
alter table watch_intervals enable row level security;
alter table events          enable row level security;
