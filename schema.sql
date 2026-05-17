-- Supabase schema for Koki Chai's 28th Birthday Crawl.
-- The app ships with a localStorage demo store. Use this schema when wiring
-- the realtime provider to Supabase channels and Storage buckets.

create table public.teams (
  id text primary key,
  name text not null,
  code text not null unique,
  nickname text not null,
  color text not null,
  route jsonb not null,
  unlocked_index integer not null default 0,
  clue_started_at timestamptz not null default now(),
  completed_at jsonb not null default '{}'::jsonb,
  clue_points integer not null default 0,
  task_points integer not null default 0,
  creativity_points integer not null default 0,
  penalty_points integer not null default 0,
  golf_scores jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create table public.submissions (
  id uuid primary key default gen_random_uuid(),
  team_id text not null references public.teams(id) on delete cascade,
  type text not null check (type in ('pub', 'sideQuest')),
  title text not null,
  pub_id text,
  proof_kind text not null check (proof_kind in ('whatsapp', 'text')),
  proof_url text not null,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  points integer not null default 0,
  created_at timestamptz not null default now()
);

create table public.game_state (
  id text primary key default 'main',
  ended boolean not null default false,
  countdown_ends_at timestamptz,
  updated_at timestamptz not null default now()
);

insert into public.game_state (id) values ('main') on conflict (id) do nothing;

create table public.app_state (
  id text primary key default 'main',
  teams jsonb not null,
  updated_at timestamptz not null default now()
);

alter publication supabase_realtime add table public.teams;
alter publication supabase_realtime add table public.submissions;
alter publication supabase_realtime add table public.game_state;
alter publication supabase_realtime add table public.app_state;

insert into storage.buckets (id, name, public)
values ('proof_uploads', 'proof_uploads', false)
on conflict (id) do nothing;
