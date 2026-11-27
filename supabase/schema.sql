-- Upskill Street: run this once in Supabase → SQL Editor → New query → Run.

create table if not exists public.users (
  device_id   text primary key,
  first_name  text not null,
  flat        text,
  created_at  timestamptz not null default now()
);

create table if not exists public.responses (
  id          bigint generated always as identity primary key,
  device_id   text not null,
  day         int  not null check (day between 1 and 60),
  task_type   text not null,
  answer      jsonb not null,
  followup    jsonb,
  correct     boolean,
  created_at  timestamptz not null default now(),
  unique (device_id, day)
);

create index if not exists responses_day_idx on public.responses (day);

-- Star rating + comment after Day 1, 3, 7 and 14 (one per person per checkpoint).
-- Already set up before this table existed? Just run this whole file again: it's safe to repeat.
create table if not exists public.feedback (
  id          bigint generated always as identity primary key,
  device_id   text not null,
  after_day   int  not null check (after_day in (1, 3, 7, 14)),
  stars       int  not null check (stars between 1 and 5),
  comment     text,
  lang        text not null default 'en',
  created_at  timestamptz not null default now(),
  unique (device_id, after_day)
);

-- Lock both tables. With RLS on and no policies, the public "anon" key can read
-- or write nothing. Only the app's server (using the secret key) can.
alter table public.users enable row level security;
alter table public.responses enable row level security;
alter table public.feedback enable row level security;
