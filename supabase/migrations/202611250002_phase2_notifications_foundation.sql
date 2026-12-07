-- Phase 2 Foundation: User-scoped in-app notifications table with strict RLS

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  recipient_account_id uuid not null references public.accounts (id) on delete cascade,
  type text not null check (type in ('system', 'opportunity_match', 'guardian_alert', 'account')),
  title text not null check (char_length(trim(title)) between 1 and 140),
  message text not null check (char_length(trim(message)) between 1 and 500),
  action_href text,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists idx_notifications_recipient_created
  on public.notifications (recipient_account_id, created_at desc);

alter table public.notifications enable row level security;

create policy "Users can view only their own notifications"
  on public.notifications for select
  using (auth.uid() = recipient_account_id);

create policy "Users can mark only their own notifications as read"
  on public.notifications for update
  using (auth.uid() = recipient_account_id)
  with check (auth.uid() = recipient_account_id);
