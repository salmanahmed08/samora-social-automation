create extension if not exists pgcrypto;

create table if not exists public.content_approvals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  caption text not null,
  platforms text[] not null default '{}',
  media_urls text[] not null default '{}',
  status text not null default 'draft'
    check (status in ('draft','pending_approval','approved','scheduled','published','rejected','failed')),
  scheduled_for timestamptz,
  zernio_post_id text,
  approved_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists content_approvals_user_status_idx
  on public.content_approvals(user_id, status, created_at desc);

alter table public.content_approvals enable row level security;

create policy "Users can read their own content"
  on public.content_approvals for select
  using (auth.uid() = user_id);

create policy "Users can create their own content"
  on public.content_approvals for insert
  with check (auth.uid() = user_id);

create policy "Users can update their own content"
  on public.content_approvals for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users can delete their own content"
  on public.content_approvals for delete
  using (auth.uid() = user_id);

create table if not exists public.integration_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  provider text not null,
  event_type text not null,
  payload jsonb not null default '{}',
  created_at timestamptz not null default now()
);

alter table public.integration_events enable row level security;

create policy "Users can read their own integration events"
  on public.integration_events for select
  using (auth.uid() = user_id);
