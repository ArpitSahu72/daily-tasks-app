-- Daily Task App - Supabase Schema
-- Run this SQL in your Supabase project's SQL Editor.

create extension if not exists "pgcrypto";

create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  title text not null,
  quadrant text not null check (quadrant in ('most_important', 'less_important', 'can_skip')),
  is_completed boolean not null default false,
  position integer not null default 1,
  created_at timestamptz not null default now()
);

-- Index for fast user-scoped ordered queries
create index if not exists tasks_user_quadrant_position_idx
  on public.tasks (user_id, quadrant, position);

-- Grant table privileges to signed-in users (RLS below isolates rows per user)
grant usage on schema public to authenticated;
grant select, insert, update, delete on table public.tasks to authenticated;

-- Enable Row Level Security
alter table public.tasks enable row level security;

-- Policies: each authenticated user can only access their own tasks
drop policy if exists "Users can read their own tasks" on public.tasks;
create policy "Users can read their own tasks"
  on public.tasks
  for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Users can insert their own tasks" on public.tasks;
create policy "Users can insert their own tasks"
  on public.tasks
  for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Users can update their own tasks" on public.tasks;
create policy "Users can update their own tasks"
  on public.tasks
  for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete their own tasks" on public.tasks;
create policy "Users can delete their own tasks"
  on public.tasks
  for delete
  to authenticated
  using (auth.uid() = user_id);
