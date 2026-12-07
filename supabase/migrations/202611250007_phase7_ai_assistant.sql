-- Phase 7: AI Guidance Assistant configuration, kill switch, and privacy-minimized interaction logs

create table if not exists public.platform_settings (
  key text primary key,
  value_json jsonb not null default '{}'::jsonb,
  updated_by uuid references public.accounts (id) on delete set null,
  updated_at timestamptz not null default now()
);

insert into public.platform_settings (key, value_json)
values
  ('ai_assistant_enabled', '{"enabled": false, "reason": "Default safe disabled state until configured"}'::jsonb),
  ('ai_prompt_version', '{"version": "v1.0"}'::jsonb)
on conflict (key) do nothing;

create table if not exists public.ai_interaction_logs (
  id uuid primary key default gen_random_uuid(),
  account_id uuid references public.accounts (id) on delete set null,
  prompt_version text not null,
  model_id text not null,
  safety_outcome text not null check (
    safety_outcome in (
      'allowed',
      'blocked_input',
      'blocked_output',
      'crisis_redirect',
      'disabled',
      'rate_limited',
      'provider_unavailable',
      'unsupported_question'
    )
  ),
  grade_band text,
  latency_ms integer check (latency_ms is null or latency_ms >= 0),
  created_at timestamptz not null default now()
);

create index if not exists idx_ai_logs_account_created
  on public.ai_interaction_logs (account_id, created_at desc);

alter table public.platform_settings enable row level security;
alter table public.ai_interaction_logs enable row level security;

-- Only service_role / server endpoints read or mutate platform_settings & ai_interaction_logs by default;
-- users may read their own non-PII interaction outcome metadata if needed.
create policy "Users can view own AI interaction log outcomes"
  on public.ai_interaction_logs for select
  using (auth.uid() = account_id);
