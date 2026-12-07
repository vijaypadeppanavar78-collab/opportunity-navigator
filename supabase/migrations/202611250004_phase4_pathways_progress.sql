-- Phase 4: Grade-aware roadmaps, steps, revision history, student activity progress, and privacy-controlled reflections

create table if not exists public.roadmaps (
  id uuid primary key default gen_random_uuid(),
  interest_id uuid not null references public.interests (id) on delete cascade,
  grade_band text not null check (grade_band in ('early_primary', 'middle_school', 'high_school')),
  stage text not null default 'beginner' check (stage in ('beginner', 'intermediate')),
  version integer not null default 1,
  title text not null,
  what_this_path_involves text not null,
  practice_routine text not null,
  equipment_and_cost text not null,
  safety_note text not null,
  guardian_discussion_prompts text[] not null default array[]::text[],
  status text not null default 'draft' check (status in ('draft', 'reviewed', 'archived')),
  editor_name text not null,
  source_reference text not null,
  revision_note text not null default 'Initial reviewed release',
  reviewed_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (interest_id, grade_band, stage, version)
);

create index if not exists idx_roadmaps_interest_grade_status
  on public.roadmaps (interest_id, grade_band, status);

create table if not exists public.roadmap_steps (
  id uuid primary key default gen_random_uuid(),
  roadmap_id uuid not null references public.roadmaps (id) on delete cascade,
  step_order integer not null check (step_order > 0),
  title text not null,
  learning_goal text not null,
  activity_description text not null,
  milestone_label text not null,
  estimated_time text not null,
  created_at timestamptz not null default now(),
  unique (roadmap_id, step_order)
);

create table if not exists public.roadmap_revisions (
  id uuid primary key default gen_random_uuid(),
  roadmap_id uuid not null references public.roadmaps (id) on delete cascade,
  version integer not null,
  change_summary text not null,
  editor_name text not null,
  reviewed_at timestamptz not null default now()
);

create table if not exists public.activity_progress (
  id uuid primary key default gen_random_uuid(),
  student_account_id uuid not null references public.accounts (id) on delete cascade,
  roadmap_step_id uuid not null references public.roadmap_steps (id) on delete cascade,
  status text not null default 'not_started' check (status in ('not_started', 'in_progress', 'completed')),
  started_at timestamptz,
  completed_at timestamptz,
  updated_at timestamptz not null default now(),
  unique (student_account_id, roadmap_step_id)
);

create index if not exists idx_activity_progress_student
  on public.activity_progress (student_account_id, updated_at desc);

create table if not exists public.reflections (
  id uuid primary key default gen_random_uuid(),
  student_account_id uuid not null references public.accounts (id) on delete cascade,
  roadmap_step_id uuid not null references public.roadmap_steps (id) on delete cascade,
  note text not null check (char_length(trim(note)) between 1 and 800),
  visibility text not null default 'private_to_student' check (visibility in ('private_to_student', 'shared_with_guardian')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (student_account_id, roadmap_step_id)
);

create index if not exists idx_reflections_student
  on public.reflections (student_account_id, updated_at desc);

-- Updated_at triggers
drop trigger if exists trg_roadmaps_updated_at on public.roadmaps;
create trigger trg_roadmaps_updated_at
  before update on public.roadmaps
  for each row execute function public.set_updated_at();

drop trigger if exists trg_activity_progress_updated_at on public.activity_progress;
create trigger trg_activity_progress_updated_at
  before update on public.activity_progress
  for each row execute function public.set_updated_at();

drop trigger if exists trg_reflections_updated_at on public.reflections;
create trigger trg_reflections_updated_at
  before update on public.reflections
  for each row execute function public.set_updated_at();

-- Enable RLS
alter table public.roadmaps enable row level security;
alter table public.roadmap_steps enable row level security;
alter table public.roadmap_revisions enable row level security;
alter table public.activity_progress enable row level security;
alter table public.reflections enable row level security;

create policy "Anyone can view reviewed roadmaps"
  on public.roadmaps for select
  using (status = 'reviewed');

create policy "Anyone can view steps for reviewed roadmaps"
  on public.roadmap_steps for select
  using (
    exists (
      select 1 from public.roadmaps r
      where r.id = roadmap_steps.roadmap_id and r.status = 'reviewed'
    )
  );

create policy "Anyone can view revisions for reviewed roadmaps"
  on public.roadmap_revisions for select
  using (
    exists (
      select 1 from public.roadmaps r
      where r.id = roadmap_revisions.roadmap_id and r.status = 'reviewed'
    )
  );

create policy "Students manage own activity progress"
  on public.activity_progress for all
  using (auth.uid() = student_account_id)
  with check (auth.uid() = student_account_id);

create policy "Guardians view linked active student activity progress"
  on public.activity_progress for select
  using (
    exists (
      select 1 from public.guardian_student_links gsl
      where gsl.guardian_account_id = auth.uid()
        and gsl.student_account_id = activity_progress.student_account_id
        and gsl.status = 'active'
    )
  );

create policy "Students manage own reflections"
  on public.reflections for all
  using (auth.uid() = student_account_id)
  with check (auth.uid() = student_account_id);

create policy "Guardians view only shared reflections for linked active students"
  on public.reflections for select
  using (
    visibility = 'shared_with_guardian'
    and exists (
      select 1 from public.guardian_student_links gsl
      where gsl.guardian_account_id = auth.uid()
        and gsl.student_account_id = reflections.student_account_id
        and gsl.status = 'active'
    )
  );

-- Seed reviewed grade-aware roadmaps for the 5 pilot interests across early_primary, middle_school, high_school
with i as (select id, slug from public.interests)
insert into public.roadmaps (
  interest_id, grade_band, stage, version, title, what_this_path_involves,
  practice_routine, equipment_and_cost, safety_note, guardian_discussion_prompts,
  status, editor_name, source_reference, revision_note, reviewed_at
)
values
  -- Football
  (
    (select id from i where slug = 'football'),
    'early_primary', 'beginner', 1,
    'Football Foundations (Grades 1–5)',
    'Learning balance, gentle ball control, passing with friends, and teamwork through playful games.',
    '2–3 short 25-minute play sessions per week with water breaks.',
    'Comfortable running shoes and a shared size-3 or size-4 ball; park or school ground.',
    'Play in shaded or safe open spaces with adult supervision. Do not copy intense adult workouts; consult a PE teacher or doctor for any pain.',
    array['Ask your guardian which local park or school session feels safe for group play.', 'Discuss comfortable shoes and water bottle habits before playing outdoors.'],
    'reviewed', 'Opportunity Navigator Editorial Team', 'Youth Physical Activity & Grassroots Play Baseline', 'Initial reviewed pilot release', '2026-11-25T00:00:00Z'
  ),
  (
    (select id from i where slug = 'football'),
    'middle_school', 'beginner', 1,
    'Football Skill Building (Grades 6–8)',
    'Developing clean passing, first touch, spatial awareness, and understanding team positions without rushing into intense specialization.',
    '3 sessions per week (40–45 minutes): 10 min warm-up, 20 min ball drills, 15 min small-sided game.',
    'Basic training shoes or turf boots, shin guards for group play, and a size-4/5 football. Public grounds or school teams often have zero or low fees.',
    'Always warm up ankles and knees, use shin guards in tackles, and rest at least 2 days a week. Seek a qualified coach or medical professional for persistent soreness.',
    array['Talk with a guardian about balancing schoolwork, rest days, and evening practice.', 'Review coach credentials and safety supervision before joining any local club.'],
    'reviewed', 'Opportunity Navigator Editorial Team', 'School & Grassroots Youth Football Guide', 'Initial reviewed pilot release', '2026-11-25T00:00:00Z'
  ),
  (
    (select id from i where slug = 'football'),
    'high_school', 'beginner', 1,
    'Football Pathways & Roles (Grades 9–12)',
    'Combining structured team play with tactical reading, fitness literacy, refereeing basics, or sports-support roles.',
    '3–4 structured sessions per week plus recovery stretching and sleep consistency.',
    'Proper footwear matched to surface, shin guards, and optional local league/school registration fees.',
    'Avoid extreme weight-cutting or unguided supplement advice; work with certified coaches and qualified sports/medical staff.',
    array['Discuss realistic time commitments alongside board/school exams.', 'Explore non-playing sports roles too, such as refereeing, coaching assistance, or sports management.'],
    'reviewed', 'Opportunity Navigator Editorial Team', 'Adolescent Sports Participation & Safety Notes', 'Initial reviewed pilot release', '2026-11-25T00:00:00Z'
  ),
  -- Singing
  (
    (select id from i where slug = 'singing'),
    'early_primary', 'beginner', 1,
    'Discovering Your Voice (Grades 1–5)',
    'Exploring rhythm, listening to melodies, and singing simple songs comfortably without straining.',
    '10–15 minutes of gentle humming, clapping rhythms, and singing favorite songs 3–4 days a week.',
    'No paid equipment needed to start; a quiet room and water nearby.',
    'Keep volume comfortable—never shout or force high notes. Stop and rest if your throat feels scratchy.',
    array['Ask a family member to share songs from different traditions you can listen to together.', 'Check if your school has a beginner music circle or choir.'],
    'reviewed', 'Opportunity Navigator Editorial Team', 'Early Music & Vocal Wellness Guide', 'Initial reviewed pilot release', '2026-11-25T00:00:00Z'
  ),
  (
    (select id from i where slug = 'singing'),
    'middle_school', 'beginner', 1,
    'Vocal Basics & Rhythm (Grades 6–8)',
    'Learning pitch accuracy, breathing from the diaphragm, basic scales/swaras, and singing confidently in small groups.',
    '20 minutes, 4 days a week: 5 min gentle warm-up, 10 min pitch/scale practice, 5 min song practice.',
    'Optional notebook for lyrics/notes; free metronome or tuner app with guardian permission.',
    'Voices change naturally during middle school; work with a qualified music teacher so you never strain your vocal cords.',
    array['Discuss whether you would enjoy classical, folk, choir, or contemporary styles.', 'Ask a guardian before signing up for online or local vocal classes.'],
    'reviewed', 'Opportunity Navigator Editorial Team', 'Middle-Grades Music Education Notes', 'Initial reviewed pilot release', '2026-11-25T00:00:00Z'
  ),
  (
    (select id from i where slug = 'singing'),
    'high_school', 'beginner', 1,
    'Vocal Craft, Theory & Production (Grades 9–12)',
    'Connecting vocal practice with music theory, stage performance, songwriting, choir leadership, or basic audio recording.',
    '25–35 minutes, 4–5 days a week balancing warm-ups, repertoire, and ear training.',
    'Notebook and optional entry-level microphone/headphones later on; local classes or school music clubs vary in cost.',
    'Use healthy vocal rest and hydration; consult a qualified voice specialist (ENT/speech therapist) for any persistent hoarseness.',
    array['Discuss balancing vocal practice with school schedules and exploring music theory or teaching.', 'Review any performance or audition commitments with a guardian first.'],
    'reviewed', 'Opportunity Navigator Editorial Team', 'Youth Vocal & Music Theory Pathway Reference', 'Initial reviewed pilot release', '2026-11-25T00:00:00Z'
  ),
  -- Drawing & Visual Design
  (
    (select id from i where slug = 'drawing-design'),
    'early_primary', 'beginner', 1,
    'Sketchbook Play & Shapes (Grades 1–5)',
    'Using basic shapes, colors, and everyday objects to tell visual stories on paper.',
    '15–20 minutes of relaxed sketching 3 times a week.',
    'Plain paper or sketchbook, pencil, eraser, and basic crayons or color pencils.',
    'Use non-toxic, age-appropriate art supplies and take eye breaks during detailed drawing.',
    array['Ask your guardian to help set up a small folder or wall space for drawings you want to keep.', 'Visit a local library or art corner to look at picture-book illustrations together.'],
    'reviewed', 'Opportunity Navigator Editorial Team', 'Foundational Visual Arts Guide', 'Initial reviewed pilot release', '2026-11-25T00:00:00Z'
  ),
  (
    (select id from i where slug = 'drawing-design'),
    'middle_school', 'beginner', 1,
    'Observation, Perspective & Design (Grades 6–8)',
    'Practicing proportions, light and shadow, layout, and beginner graphic design or comic storytelling.',
    '25–30 minutes, 3–4 days a week mixing observation studies with creative prompts.',
    'Sketchbook, HB/2B pencils, ruler, and optional free digital drawing tools on a shared device.',
    'Keep good desk posture and lighting while drawing; balance screen-based digital art with paper sketching.',
    array['Talk about which visual styles interest you most: comics, posters, nature art, or product sketches.', 'Ask a guardian before downloading or sharing artwork on external apps.'],
    'reviewed', 'Opportunity Navigator Editorial Team', 'Middle-School Visual Design Baseline', 'Initial reviewed pilot release', '2026-11-25T00:00:00Z'
  ),
  (
    (select id from i where slug = 'drawing-design'),
    'high_school', 'beginner', 1,
    'Visual Communication & Portfolio Craft (Grades 9–12)',
    'Building typography, color contrast, layout hierarchy, and small thematic series across paper and digital media.',
    '30–45 minutes, 4 days a week including reviewing your own drafts for clarity.',
    'Sketchbook plus optional open-source design tools (e.g., Krita, Inkscape, Penpot) on a computer.',
    'Take regular posture and screen breaks; remember portfolios show growth over time rather than perfection.',
    array['Discuss exploring design fields such as UI/UX, illustration, industrial design, or animation.', 'Check costs and credibility before paying for any external portfolio workshop.'],
    'reviewed', 'Opportunity Navigator Editorial Team', 'Design Literacy & Portfolio Guide', 'Initial reviewed pilot release', '2026-11-25T00:00:00Z'
  ),
  -- Coding & Robotics
  (
    (select id from i where slug = 'coding-robotics'),
    'early_primary', 'beginner', 1,
    'Logic Puzzles & Block Stories (Grades 1–5)',
    'Learning sequencing, loops, and cause-and-effect through unplugged logic games and visual block coding.',
    '20 minutes, 2–3 times a week with a guardian or school club.',
    'Paper cards for unplugged games; shared tablet/computer with free offline/sandboxed block tools like Scratch.',
    'Keep screen sessions short and supervised; never share personal details in online coding communities.',
    array['Try an offline "give step-by-step robot instructions" game at home with a guardian.', 'Check school computer lab or library coding hours.'],
    'reviewed', 'Opportunity Navigator Editorial Team', 'CS Unplugged & Early Computing Guide', 'Initial reviewed pilot release', '2026-11-25T00:00:00Z'
  ),
  (
    (select id from i where slug = 'coding-robotics'),
    'middle_school', 'beginner', 1,
    'First Programs & Sensor Thinking (Grades 6–8)',
    'Moving from block logic to simple text code (Python/HTML) and understanding how inputs, sensors, and outputs work.',
    '30 minutes, 3 days a week building tiny testable projects.',
    'Shared computer with free tools; basic microcontroller kits only if available via school maker lab.',
    'Follow electrical safety with battery/USB hardware kits under adult supervision; take 20-20-20 eye breaks.',
    array['Discuss safe websites and software tools before installing anything.', 'Ask if your school has an Atal Tinkering Lab or robotics club.'],
    'reviewed', 'Opportunity Navigator Editorial Team', 'Middle-School Computing & Maker Guide', 'Initial reviewed pilot release', '2026-11-25T00:00:00Z'
  ),
  (
    (select id from i where slug = 'coding-robotics'),
    'high_school', 'beginner', 1,
    'Software Projects & Applied Engineering (Grades 9–12)',
    'Designing small real-world tools, debugging systematically, learning data structures, and collaborating cleanly.',
    '40 minutes, 3–4 days a week pairing small builds with reading documentation.',
    'Computer with free open-source editors and languages; paid bootcamps are not required to learn fundamentals.',
    'Practice digital security hygiene (never publish private keys or personal info) and maintain healthy sleep schedules.',
    array['Talk with a guardian or CS teacher about building one practical project for your school or community.', 'Compare academic CS, vocational tech, and product-building roles.'],
    'reviewed', 'Opportunity Navigator Editorial Team', 'Secondary Computer Science Pathway Notes', 'Initial reviewed pilot release', '2026-11-25T00:00:00Z'
  ),
  -- Game Design & Development
  (
    (select id from i where slug = 'game-design-development'),
    'early_primary', 'beginner', 1,
    'Paper Games & Rule Makers (Grades 1–5)',
    'Inventing board games, card rules, mazes, and stories on paper to see how games are designed.',
    '20 minutes, 2 times a week crafting and playtesting with family.',
    'Paper, cardboard, markers, dice or buttons—zero screen cost needed.',
    'Focus on offline game making and balanced screen habits; avoid unmoderated online gaming chats.',
    array['Playtest a 5-minute paper board game you invented with a guardian.', 'Talk about what makes a game fair and fun for every player.'],
    'reviewed', 'Opportunity Navigator Editorial Team', 'Playful Game Design Foundations', 'Initial reviewed pilot release', '2026-11-25T00:00:00Z'
  ),
  (
    (select id from i where slug = 'game-design-development'),
    'middle_school', 'beginner', 1,
    'From Playing to Creating Games (Grades 6–8)',
    'Separating roles in the gaming industry—design, programming, art, sound, storytelling, and testing—by building small 2D prototypes.',
    '30 minutes, 3 days a week alternating paper design and beginner interactive editors.',
    'Paper notebook plus free tools (Scratch, Twine, or beginner Godot) on a shared computer.',
    'Follow healthy screen-time boundaries and guardian-approved privacy rules on any gaming or creator platform.',
    array['Discuss the difference between playing games and creating art, stories, sound, or code for games.', 'Set clear weekly screen and study balance rules together.'],
    'reviewed', 'Opportunity Navigator Editorial Team', 'Youth Game Craft & Digital Safety Guide', 'Initial reviewed pilot release', '2026-11-25T00:00:00Z'
  ),
  (
    (select id from i where slug = 'game-design-development'),
    'high_school', 'beginner', 1,
    'Game Systems, Craft & Industry Roles (Grades 9–12)',
    'Building small playable vertical slices while exploring programming, level design, 2D/3D art, audio, QA testing, or esports operations.',
    '40 minutes, 3–4 days a week scoped to small finishable mini-games.',
    'Computer with free engines (Godot/Unity personal or web JS) and open-source art/audio tools.',
    'Avoid "crunch" habits—sleep and school balance come first; check age rules and legitimacy before entering any esports event.',
    array['Discuss which specific craft (coding, art, writing, audio, QA, production) excites you most.', 'Review any online jam or competition rules with a guardian before participating.'],
    'reviewed', 'Opportunity Navigator Editorial Team', 'Interactive Media & Game Industry Overview', 'Initial reviewed pilot release', '2026-11-25T00:00:00Z'
  )
on conflict (interest_id, grade_band, stage, version) do nothing;

-- Seed 3 beginner steps for every seeded roadmap
insert into public.roadmap_steps (
  roadmap_id, step_order, title, learning_goal, activity_description, milestone_label, estimated_time
)
select
  r.id,
  s.step_order,
  case
    when s.step_order = 1 then 'Step 1: Observe and try a low-pressure starter activity'
    when s.step_order = 2 then 'Step 2: Build a short weekly practice habit'
    else 'Step 3: Create or share a small milestone with a guardian or teacher'
  end,
  case
    when s.step_order = 1 then 'Understand the basics of ' || i.name || ' safely at your grade level.'
    when s.step_order = 2 then 'Develop consistency and core beginner skills without rushing.'
    else 'Reflect on what you enjoyed and choose your next exploration step.'
  end,
  case
    when s.step_order = 1 then 'Try one 15–25 minute beginner session focused on curiosity rather than scores: ' || r.what_this_path_involves
    when s.step_order = 2 then 'Follow the recommended starter routine this week: ' || r.practice_routine
    else 'Write a brief reflection on what felt fun or tricky, and discuss one prompt with your guardian or teacher.'
  end,
  case
    when s.step_order = 1 then 'First try completed'
    when s.step_order = 2 then 'Starter routine practiced'
    else 'Reflection & next step chosen'
  end,
  case
    when r.grade_band = 'early_primary' then '15–20 mins'
    when r.grade_band = 'middle_school' then '25–35 mins'
    else '30–45 mins'
  end
from public.roadmaps r
join public.interests i on i.id = r.interest_id
cross join (values (1), (2), (3)) as s(step_order)
on conflict (roadmap_id, step_order) do nothing;

-- Seed initial revision history for every seeded roadmap
insert into public.roadmap_revisions (roadmap_id, version, change_summary, editor_name, reviewed_at)
select
  r.id,
  r.version,
  r.revision_note,
  r.editor_name,
  r.reviewed_at
from public.roadmaps r
where not exists (
  select 1 from public.roadmap_revisions rr where rr.roadmap_id = r.id and rr.version = r.version
);
