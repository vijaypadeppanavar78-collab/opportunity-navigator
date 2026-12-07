-- Phase 0 & Phase 1 Core Identity, Guardian Links, Consent, and Auth Audit Schema
-- Uses PostgreSQL Row-Level Security (RLS) and server-authoritative role constraints.

create extension if not exists pgcrypto;

-- 1. Accounts table linked 1:1 with auth.users
create table if not exists public.accounts (
  id uuid primary key references auth.users (id) on delete cascade,
  role text not null check (role in ('student', 'guardian', 'mentor', 'provider', 'admin')),
  display_name text not null check (char_length(trim(display_name)) between 2 and 80),
  status text not null default 'active' check (status in ('active', 'suspended', 'deletion_requested')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_accounts_role on public.accounts (role);
create index if not exists idx_accounts_status on public.accounts (status);

-- 2. Student profiles (minimal child-safe profile; age/grade optional until needed)
create table if not exists public.student_profiles (
  account_id uuid primary key references public.accounts (id) on delete cascade,
  age_band text check (age_band in ('4-7', '8-10', '11-13', '14-16', '17-18') or age_band is null),
  grade_band text check (grade_band in ('early_primary', 'upper_primary', 'middle_school', 'high_school') or grade_band is null),
  city_region text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 3. Guardian profiles
create table if not exists public.guardian_profiles (
  account_id uuid primary key references public.accounts (id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 4. Guardian-to-student relationship links
create table if not exists public.guardian_student_links (
  id uuid primary key default gen_random_uuid(),
  guardian_account_id uuid not null references public.accounts (id) on delete cascade,
  student_account_id uuid not null references public.accounts (id) on delete cascade,
  relationship text not null default 'parent_guardian',
  status text not null default 'pending' check (status in ('pending', 'active', 'revoked')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (guardian_account_id, student_account_id),
  check (guardian_account_id <> student_account_id)
);

create index if not exists idx_guardian_links_guardian on public.guardian_student_links (guardian_account_id, status);
create index if not exists idx_guardian_links_student on public.guardian_student_links (student_account_id, status);

-- 5. Consent records
create table if not exists public.consent_records (
  id uuid primary key default gen_random_uuid(),
  student_account_id uuid not null references public.accounts (id) on delete cascade,
  guardian_account_id uuid not null references public.accounts (id) on delete cascade,
  consent_type text not null,
  consent_version text not null,
  status text not null check (status in ('granted', 'withdrawn')),
  granted_at timestamptz not null default now(),
  withdrawn_at timestamptz
);

create index if not exists idx_consent_student on public.consent_records (student_account_id, status);

-- 6. Auth & account security audit log (never stores passwords, tokens, or secrets)
create table if not exists public.auth_audit_logs (
  id uuid primary key default gen_random_uuid(),
  account_id uuid references public.accounts (id) on delete set null,
  event_type text not null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_auth_audit_account on public.auth_audit_logs (account_id, created_at desc);

-- Updated_at trigger helper
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_accounts_updated_at on public.accounts;
create trigger trg_accounts_updated_at
  before update on public.accounts
  for each row execute function public.set_updated_at();

drop trigger if exists trg_student_profiles_updated_at on public.student_profiles;
create trigger trg_student_profiles_updated_at
  before update on public.student_profiles
  for each row execute function public.set_updated_at();

drop trigger if exists trg_guardian_profiles_updated_at on public.guardian_profiles;
create trigger trg_guardian_profiles_updated_at
  before update on public.guardian_profiles
  for each row execute function public.set_updated_at();

drop trigger if exists trg_guardian_links_updated_at on public.guardian_student_links;
create trigger trg_guardian_links_updated_at
  before update on public.guardian_student_links
  for each row execute function public.set_updated_at();

-- Prevent client-side role escalation on accounts table
create or replace function public.prevent_role_self_escalation()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.role() <> 'service_role' and new.role is distinct from old.role then
    raise exception 'Role changes require server authorization.';
  end if;
  return new;
end;
$$;

drop trigger if exists trg_prevent_role_escalation on public.accounts;
create trigger trg_prevent_role_escalation
  before update on public.accounts
  for each row execute function public.prevent_role_self_escalation();

-- Automatically provision account + role profile on auth.users creation
-- Self-signup metadata can never assign 'admin'.
create or replace function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  requested_role text;
  safe_role text;
  safe_name text;
begin
  requested_role := coalesce(new.raw_user_meta_data ->> 'role', 'student');
  if requested_role in ('student', 'guardian', 'mentor', 'provider') then
    safe_role := requested_role;
  else
    safe_role := 'student';
  end if;

  safe_name := left(trim(coalesce(new.raw_user_meta_data ->> 'display_name', 'Explorer')), 80);
  if char_length(safe_name) < 2 then
    safe_name := 'Explorer';
  end if;

  insert into public.accounts (id, role, display_name)
  values (new.id, safe_role, safe_name)
  on conflict (id) do nothing;

  if safe_role = 'student' then
    insert into public.student_profiles (account_id)
    values (new.id)
    on conflict (account_id) do nothing;
  elsif safe_role = 'guardian' then
    insert into public.guardian_profiles (account_id)
    values (new.id)
    on conflict (account_id) do nothing;
  end if;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_auth_user();

-- Enable Row-Level Security
alter table public.accounts enable row level security;
alter table public.student_profiles enable row level security;
alter table public.guardian_profiles enable row level security;
alter table public.guardian_student_links enable row level security;
alter table public.consent_records enable row level security;
alter table public.auth_audit_logs enable row level security;

-- Accounts RLS
create policy "Users can view own account"
  on public.accounts for select
  using (auth.uid() = id);

create policy "Users can update own display name and status request"
  on public.accounts for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- Student profiles RLS
create policy "Students can view and update own profile"
  on public.student_profiles for select
  using (auth.uid() = account_id);

create policy "Students can update own profile"
  on public.student_profiles for update
  using (auth.uid() = account_id)
  with check (auth.uid() = account_id);

create policy "Guardians can view linked active student profiles"
  on public.student_profiles for select
  using (
    exists (
      select 1
      from public.guardian_student_links gsl
      where gsl.guardian_account_id = auth.uid()
        and gsl.student_account_id = student_profiles.account_id
        and gsl.status = 'active'
    )
  );

-- Guardian profiles RLS
create policy "Guardians can view and update own profile"
  on public.guardian_profiles for select
  using (auth.uid() = account_id);

-- Guardian links RLS
create policy "Participants can view own guardian links"
  on public.guardian_student_links for select
  using (auth.uid() = guardian_account_id or auth.uid() = student_account_id);

-- Consent records RLS
create policy "Participants can view own consent records"
  on public.consent_records for select
  using (auth.uid() = guardian_account_id or auth.uid() = student_account_id);

-- Auth audit logs RLS (own logs only; admin access handled server-side or via explicit admin policy)
create policy "Users can view own auth audit events"
  on public.auth_audit_logs for select
  using (auth.uid() = account_id);
