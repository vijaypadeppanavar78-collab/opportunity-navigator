-- Phase 8: Moderation escalation fields, privacy data export requests, and aggregate product analytics

alter table public.user_reports
  add column if not exists priority text not null default 'normal'
    check (priority in ('normal', 'safeguarding_urgent')),
  add column if not exists assigned_owner text,
  add column if not exists escalated_at timestamptz,
  add column if not exists resolution_note text;

create index if not exists idx_user_reports_status_priority
  on public.user_reports (status, priority, created_at desc);

create table if not exists public.data_export_requests (
  id uuid primary key default gen_random_uuid(),
  account_id uuid not null references public.accounts (id) on delete cascade,
  status text not null default 'completed' check (status in ('requested', 'completed', 'rejected')),
  created_at timestamptz not null default now(),
  completed_at timestamptz default now()
);

create index if not exists idx_data_export_account
  on public.data_export_requests (account_id, created_at desc);

create table if not exists public.product_events (
  id uuid primary key default gen_random_uuid(),
  event_name text not null,
  role text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

alter table public.data_export_requests enable row level security;
alter table public.product_events enable row level security;

create policy "Users can view own data export requests"
  on public.data_export_requests for select
  using (auth.uid() = account_id);
