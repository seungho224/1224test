create table if not exists public.club_notes (
  id uuid primary key default gen_random_uuid(),
  category text not null check (category in ('announcements', 'rules', 'activities', 'other')),
  title text not null check (char_length(title) between 1 and 100),
  content text not null check (char_length(content) between 1 and 4000),
  author_id text not null,
  author_name text not null,
  created_at timestamptz not null default now()
);

create index if not exists club_notes_category_created_at_idx
  on public.club_notes (category, created_at desc);

create table if not exists public.club_schedules (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 1 and 100),
  starts_at timestamptz not null,
  location text not null check (char_length(location) between 1 and 100),
  description text not null check (char_length(description) between 1 and 1000),
  created_by text not null,
  created_by_name text not null,
  notified_1d boolean not null default false,
  notified_1h boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists club_schedules_starts_at_idx
  on public.club_schedules (starts_at asc);

create index if not exists club_schedules_pending_1d_idx
  on public.club_schedules (starts_at asc)
  where notified_1d = false;

create index if not exists club_schedules_pending_1h_idx
  on public.club_schedules (starts_at asc)
  where notified_1h = false;

alter table public.club_notes enable row level security;
alter table public.club_schedules enable row level security;

revoke all on public.club_notes, public.club_schedules from anon, authenticated;
grant all on public.club_notes, public.club_schedules to service_role;

drop policy if exists "club admins can read notes" on public.club_notes;
drop policy if exists "club admins can insert notes" on public.club_notes;
drop policy if exists "club admins can update notes" on public.club_notes;
drop policy if exists "club admins can delete notes" on public.club_notes;
drop policy if exists "club admins can read schedules" on public.club_schedules;
drop policy if exists "club admins can insert schedules" on public.club_schedules;
drop policy if exists "club admins can update schedules" on public.club_schedules;
drop policy if exists "club admins can delete schedules" on public.club_schedules;
drop policy if exists "public can manage notes" on public.club_notes;
drop policy if exists "public can manage schedules" on public.club_schedules;

-- Public writes go through the Vercel API using the service-role key.
-- Anonymous clients have no direct table grants. Never expose the server key.
