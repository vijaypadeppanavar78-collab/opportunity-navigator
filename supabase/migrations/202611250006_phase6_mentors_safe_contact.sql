-- Phase 6: Verified mentor/provider profiles, credentials, guardian-mediated requests, and blocks

create table if not exists public.mentor_profiles (
  id uuid primary key default gen_random_uuid(),
  account_id uuid not null unique references public.accounts (id) on delete cascade,
  display_name text not null check (char_length(trim(display_name)) between 2 and 80),
  headline text not null check (char_length(trim(headline)) between 4 and 140),
  bio text not null check (char_length(trim(bio)) between 20 and 1500),
  skills text[] not null default array[]::text[],
  experience_summary text not null,
  service_format text not null check (service_format in ('online', 'in_person', 'hybrid')),
  city_region text not null default 'Online / India',
  pricing_type text not null default 'free' check (pricing_type in ('free', 'paid', 'sliding_scale')),
  pricing_summary text not null default 'Free introductory guidance',
  availability_summary text not null,
  response_expectation text not null default 'Typically replies within 3–5 days',
  is_sponsored boolean not null default false,
  verification_status text not null default 'pending_review'
    check (verification_status in ('draft', 'pending_review', 'needs_info', 'verified', 'rejected')),
  verification_scope text not null default 'Pending staff verification',
  verified_at timestamptz,
  moderation_status text not null default 'active'
    check (moderation_status in ('active', 'suspended')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_mentor_profiles_visibility
  on public.mentor_profiles (verification_status, moderation_status);

create table if not exists public.mentor_credentials (
  id uuid primary key default gen_random_uuid(),
  mentor_profile_id uuid not null references public.mentor_profiles (id) on delete cascade,
  credential_title text not null check (char_length(trim(credential_title)) between 2 and 140),
  issuer text not null check (char_length(trim(issuer)) between 2 and 140),
  year_obtained integer check (year_obtained is null or (year_obtained >= 1950 and year_obtained <= 2035)),
  evidence_storage_path text,
  review_status text not null default 'pending' check (review_status in ('pending', 'verified', 'rejected')),
  created_at timestamptz not null default now()
);

create table if not exists public.mentor_requests (
  id uuid primary key default gen_random_uuid(),
  student_account_id uuid not null references public.accounts (id) on delete cascade,
  guardian_account_id uuid not null references public.accounts (id) on delete cascade,
  mentor_profile_id uuid not null references public.mentor_profiles (id) on delete cascade,
  topic text not null check (char_length(trim(topic)) between 4 and 120),
  student_message text not null check (char_length(trim(student_message)) between 10 and 600),
  guardian_note text,
  mentor_response_note text,
  status text not null default 'pending_guardian_approval'
    check (status in (
      'pending_guardian_approval',
      'needs_student_info',
      'guardian_declined',
      'guardian_approved',
      'mentor_responded',
      'mentor_declined',
      'closed'
    )),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_mentor_requests_guardian
  on public.mentor_requests (guardian_account_id, status, created_at desc);
create index if not exists idx_mentor_requests_mentor
  on public.mentor_requests (mentor_profile_id, status, created_at desc);
create index if not exists idx_mentor_requests_student
  on public.mentor_requests (student_account_id, created_at desc);

create table if not exists public.user_blocks (
  id uuid primary key default gen_random_uuid(),
  blocker_account_id uuid not null references public.accounts (id) on delete cascade,
  blocked_account_id uuid not null references public.accounts (id) on delete cascade,
  reason text,
  created_at timestamptz not null default now(),
  unique (blocker_account_id, blocked_account_id),
  check (blocker_account_id <> blocked_account_id)
);

-- Updated_at triggers
drop trigger if exists trg_mentor_profiles_updated_at on public.mentor_profiles;
create trigger trg_mentor_profiles_updated_at
  before update on public.mentor_profiles
  for each row execute function public.set_updated_at();

drop trigger if exists trg_mentor_requests_updated_at on public.mentor_requests;
create trigger trg_mentor_requests_updated_at
  before update on public.mentor_requests
  for each row execute function public.set_updated_at();

-- Prevent mentors/providers from self-awarding verified or active moderation status
create or replace function public.prevent_mentor_self_verification()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.role() <> 'service_role' then
    if tg_op = 'INSERT' then
      new.verification_status := 'pending_review';
      new.moderation_status := 'active';
      new.verified_at := null;
      new.verification_scope := 'Pending staff verification';
    elsif tg_op = 'UPDATE' then
      if new.verification_status is distinct from old.verification_status
         or new.moderation_status is distinct from old.moderation_status
         or new.verification_scope is distinct from old.verification_scope
         or new.verified_at is distinct from old.verified_at then
        raise exception 'Verification and moderation changes require administrator authorization.';
      end if;
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_prevent_mentor_self_verification on public.mentor_profiles;
create trigger trg_prevent_mentor_self_verification
  before insert or update on public.mentor_profiles
  for each row execute function public.prevent_mentor_self_verification();

-- Enable RLS
alter table public.mentor_profiles enable row level security;
alter table public.mentor_credentials enable row level security;
alter table public.mentor_requests enable row level security;
alter table public.user_blocks enable row level security;

create policy "Anyone can view verified active mentor profiles"
  on public.mentor_profiles for select
  using (verification_status = 'verified' and moderation_status = 'active');

create policy "Mentors can manage own mentor profile"
  on public.mentor_profiles for all
  using (auth.uid() = account_id)
  with check (auth.uid() = account_id);

create policy "Mentors can view and submit own credentials"
  on public.mentor_credentials for all
  using (
    exists (
      select 1 from public.mentor_profiles mp
      where mp.id = mentor_credentials.mentor_profile_id
        and mp.account_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.mentor_profiles mp
      where mp.id = mentor_credentials.mentor_profile_id
        and mp.account_id = auth.uid()
    )
  );

create policy "Students can view and create own mentor requests"
  on public.mentor_requests for select
  using (auth.uid() = student_account_id);

create policy "Students can submit pending mentor requests"
  on public.mentor_requests for insert
  with check (
    auth.uid() = student_account_id
    and status = 'pending_guardian_approval'
  );

create policy "Guardians can view and review linked mentor requests"
  on public.mentor_requests for select
  using (auth.uid() = guardian_account_id);

create policy "Guardians can update linked mentor requests"
  on public.mentor_requests for update
  using (auth.uid() = guardian_account_id)
  with check (auth.uid() = guardian_account_id);

create policy "Mentors can view only guardian-approved requests"
  on public.mentor_requests for select
  using (
    status in ('guardian_approved', 'mentor_responded', 'mentor_declined', 'closed')
    and exists (
      select 1 from public.mentor_profiles mp
      where mp.id = mentor_requests.mentor_profile_id
        and mp.account_id = auth.uid()
    )
  );

create policy "Users manage own block list"
  on public.user_blocks for all
  using (auth.uid() = blocker_account_id)
  with check (auth.uid() = blocker_account_id);
