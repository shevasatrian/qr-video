-- QR video tracking schema
-- Apply via Supabase SQL editor or `psql $DATABASE_URL -f supabase/migrations/0001_init.sql`.

create extension if not exists "pgcrypto";

create table if not exists visitors (
    id              uuid primary key default gen_random_uuid(),
    anonymous_id    uuid not null unique,
    first_seen_at   timestamptz not null default now(),
    last_seen_at    timestamptz not null default now(),
    country         text,
    city            text,
    browser         text,
    os              text,
    device_type     text,
    language        text,
    timezone        text,
    screen_w        int,
    screen_h        int
);

create table if not exists sessions (
    id                    uuid primary key,
    visitor_id            uuid not null references visitors(id) on delete cascade,
    started_at            timestamptz not null default now(),
    ended_at              timestamptz,
    referrer              text,
    user_agent            text,
    ip_hash               text,
    total_watch_seconds   numeric(10,2) not null default 0,
    completed             boolean not null default false
);

create index if not exists sessions_visitor_id_idx  on sessions(visitor_id);
create index if not exists sessions_started_at_idx  on sessions(started_at desc);

create table if not exists watch_intervals (
    id          bigserial primary key,
    session_id  uuid not null references sessions(id) on delete cascade,
    start_sec   numeric(8,2) not null,
    end_sec     numeric(8,2) not null,
    created_at  timestamptz not null default now(),
    constraint watch_intervals_range_chk check (end_sec >= start_sec)
);

create index if not exists watch_intervals_session_idx on watch_intervals(session_id, start_sec);

create table if not exists events (
    id            bigserial primary key,
    session_id    uuid not null references sessions(id) on delete cascade,
    kind          text not null,
    at_video_sec  numeric(8,2),
    created_at    timestamptz not null default now()
);

create index if not exists events_session_idx on events(session_id, created_at);
