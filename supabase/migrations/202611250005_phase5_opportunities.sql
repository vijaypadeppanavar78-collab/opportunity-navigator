-- Phase 5: Source-backed opportunity catalogue, verification workflow, saved tracking, reporting, and audit logs

create table if not exists public.opportunities (
  id uuid primary key default gen_random_uuid(),
  interest_id uuid references public.interests (id) on delete set null,
  created_by_account_id uuid references public.accounts (id) on delete set null,
  title text not null check (char_length(trim(title)) between 4 and 140),
  organizer_name text not null check (char_length(trim(organizer_name)) between 2 and 120),
  description text not null,
  mode text not null check (mode in ('online', 'in_person', 'hybrid')),
  city_region text not null default 'India / Multi-city',
  age_min integer check (age_min is null or (age_min >= 4 and age_min <= 25)),
  age_max integer check (age_max is null or (age_max >= 4 and age_max <= 25)),
  grade_bands text[] not null default array['early_primary', 'middle_school', 'high_school']::text[],
  cost_type text not null default 'unknown' check (cost_type in ('free', 'paid', 'scholarship_available', 'unknown')),
  cost_summary text not null default 'Check official source for current fee details.',
  eligibility_summary text not null default 'Check official source for current eligibility rules.',
  application_url text,
  source_url text not null,
  source_label text not null,
  is_government_programme boolean not null default false,
  is_sample_demo boolean not null default false,
  is_sponsored boolean not null default false,
  deadline_at timestamptz,
  starts_at timestamptz,
  verification_status text not null default 'submitted'
    check (verification_status in ('draft', 'submitted', 'under_review', 'verified', 'needs_update', 'expired', 'rejected')),
  last_checked_at timestamptz,
  next_review_at timestamptz,
  reviewer_note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_opportunities_status_deadline
  on public.opportunities (verification_status, deadline_at);
create index if not exists idx_opportunities_interest
  on public.opportunities (interest_id, verification_status);

create table if not exists public.opportunity_verifications (
  id uuid primary key default gen_random_uuid(),
  opportunity_id uuid not null references public.opportunities (id) on delete cascade,
  reviewer_account_id uuid references public.accounts (id) on delete set null,
  previous_status text not null,
  new_status text not null,
  evidence_note text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.saved_opportunities (
  id uuid primary key default gen_random_uuid(),
  student_account_id uuid not null references public.accounts (id) on delete cascade,
  opportunity_id uuid not null references public.opportunities (id) on delete cascade,
  application_status text not null default 'saved'
    check (application_status in ('saved', 'planning', 'applied', 'completed', 'archived')),
  notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (student_account_id, opportunity_id)
);

create index if not exists idx_saved_opportunities_student
  on public.saved_opportunities (student_account_id, updated_at desc);

create table if not exists public.user_reports (
  id uuid primary key default gen_random_uuid(),
  reporter_account_id uuid references public.accounts (id) on delete set null,
  target_type text not null check (target_type in ('opportunity', 'mentor', 'content', 'other')),
  target_id uuid not null,
  reason_category text not null check (reason_category in ('inaccurate_info', 'expired_listing', 'unsafe_claim', 'suspicious_contact', 'other')),
  details text not null check (char_length(trim(details)) between 10 and 600),
  status text not null default 'open' check (status in ('open', 'under_review', 'resolved', 'dismissed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.admin_audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_account_id uuid references public.accounts (id) on delete set null,
  action text not null,
  target_type text not null,
  target_id uuid,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- Updated_at triggers
drop trigger if exists trg_opportunities_updated_at on public.opportunities;
create trigger trg_opportunities_updated_at
  before update on public.opportunities
  for each row execute function public.set_updated_at();

drop trigger if exists trg_saved_opportunities_updated_at on public.saved_opportunities;
create trigger trg_saved_opportunities_updated_at
  before update on public.saved_opportunities
  for each row execute function public.set_updated_at();

drop trigger if exists trg_user_reports_updated_at on public.user_reports;
create trigger trg_user_reports_updated_at
  before update on public.user_reports
  for each row execute function public.set_updated_at();

-- Enable RLS
alter table public.opportunities enable row level security;
alter table public.opportunity_verifications enable row level security;
alter table public.saved_opportunities enable row level security;
alter table public.user_reports enable row level security;
alter table public.admin_audit_logs enable row level security;

create policy "Anyone can view published or expired opportunities"
  on public.opportunities for select
  using (verification_status in ('verified', 'needs_update', 'expired'));

create policy "Creators can view own submitted opportunities"
  on public.opportunities for select
  using (auth.uid() = created_by_account_id);

create policy "Students manage own saved opportunities"
  on public.saved_opportunities for all
  using (auth.uid() = student_account_id)
  with check (auth.uid() = student_account_id);

create policy "Guardians view linked active student saved opportunities"
  on public.saved_opportunities for select
  using (
    exists (
      select 1 from public.guardian_student_links gsl
      where gsl.guardian_account_id = auth.uid()
        and gsl.student_account_id = saved_opportunities.student_account_id
        and gsl.status = 'active'
    )
  );

create policy "Authenticated users can submit reports"
  on public.user_reports for insert
  with check (auth.uid() = reporter_account_id);

create policy "Users can view own submitted reports"
  on public.user_reports for select
  using (auth.uid() = reporter_account_id);

-- Seed: 1 official Khelo India informational record + clearly labeled sample/demo listings
with i as (select id, slug from public.interests)
insert into public.opportunities (
  id, interest_id, title, organizer_name, description, mode, city_region,
  age_min, age_max, grade_bands, cost_type, cost_summary, eligibility_summary,
  application_url, source_url, source_label, is_government_programme, is_sample_demo,
  deadline_at, verification_status, last_checked_at, next_review_at, reviewer_note
)
values
  (
    '11111111-1111-4111-8111-111111111101',
    (select id from i where slug = 'football'),
    'Khelo India — National Sports Development Information Portal',
    'Ministry of Youth Affairs and Sports / Sports Authority of India (Public Portal)',
    'Official information portal covering Khelo India Youth Games, Khelo India Centres, and athlete identification guidelines. Opportunity Navigator is an independent discovery platform and is not affiliated with Khelo India; review eligibility directly on the official portal.',
    'in_person',
    'Pan-India (state & district centres vary)',
    10,
    18,
    array['upper_primary', 'middle_school', 'high_school']::text[],
    'unknown',
    'Publicly supported centres may have low or zero fees depending on scheme; verify directly on kheloindia.gov.in. Funding or selection is never guaranteed.',
    'Eligibility varies by discipline, age category, and state/national trial notifications published on the official Khelo India portal.',
    'https://kheloindia.gov.in/',
    'https://kheloindia.gov.in/',
    'Official Khelo India Portal',
    true,
    false,
    null,
    'verified',
    '2026-11-25T00:00:00Z',
    '2027-02-25T00:00:00Z',
    'Verified official public information source; clearly notes no platform endorsement or guaranteed selection.'
  ),
  (
    '11111111-1111-4111-8111-111111111102',
    (select id from i where slug = 'singing'),
    'Sample Demo: Weekend Youth Choir & Vocal Basics Circle',
    'Community Music Collective (Sample Demo Listing)',
    'Clearly labeled sample/demo listing demonstrating how verified local vocal workshops appear with fee, age, schedule, and source metadata.',
    'hybrid',
    'Bengaluru (Sample)',
    8,
    15,
    array['early_primary', 'middle_school']::text[],
    'free',
    'Sample demo entry (listed as free community session for demonstration).',
    'Open to beginner singers ages 8–15 with guardian consent.',
    null,
    'https://example.org/sample-youth-choir',
    'Sample Demo Record (not a live listing)',
    false,
    true,
    '2027-06-30T18:00:00Z',
    'verified',
    '2026-11-25T00:00:00Z',
    '2027-01-25T00:00:00Z',
    'Marked as sample demo data for pilot workflow verification.'
  ),
  (
    '11111111-1111-4111-8111-111111111103',
    (select id from i where slug = 'game-design-development'),
    'Sample Demo: Beginner Paper & 2D Game Making Lab',
    'Open Maker Studio (Sample Demo Listing)',
    'Clearly labeled sample/demo listing showing how safe beginner game-creation workshops present screen-balance and guardian rules.',
    'online',
    'Online (IST)',
    10,
    16,
    array['middle_school', 'high_school']::text[],
    'free',
    'Free open-source tools only (demo record).',
    'Grades 6–10; guardian sign-off required for minor attendees.',
    null,
    'https://example.org/sample-game-lab',
    'Sample Demo Record (not a live listing)',
    false,
    true,
    '2027-05-15T18:00:00Z',
    'verified',
    '2026-11-25T00:00:00Z',
    '2027-01-25T00:00:00Z',
    'Marked as sample demo data for pilot workflow verification.'
  ),
  (
    '11111111-1111-4111-8111-111111111104',
    (select id from i where slug = 'football'),
    'Sample Demo: Expired Summer Grassroots Football Camp',
    'District Sports Association (Sample Expired Listing)',
    'Demonstrates how expired listings are clearly flagged as expired and hidden from active search results by default.',
    'in_person',
    'Pune (Sample)',
    10,
    14,
    array['middle_school']::text[],
    'paid',
    'Sample demo fee info.',
    'Ages 10–14.',
    null,
    'https://example.org/sample-expired-camp',
    'Sample Demo Record (Expired)',
    false,
    true,
    '2025-05-01T00:00:00Z',
    'expired',
    '2025-04-01T00:00:00Z',
    null,
    'Expired sample listing used to verify expiry filters and labels.'
  )
on conflict (id) do nothing;
