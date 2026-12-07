-- Phase 3: Data-driven field categories, interests, field content, relationships, and student followed interests

create table if not exists public.interest_categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null check (char_length(trim(name)) between 2 and 80),
  description text not null,
  sort_order integer not null default 0,
  status text not null default 'active' check (status in ('active', 'archived')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_interest_categories_status_sort
  on public.interest_categories (status, sort_order);

create table if not exists public.interests (
  id uuid primary key default gen_random_uuid(),
  category_id uuid not null references public.interest_categories (id) on delete restrict,
  slug text not null unique,
  name text not null check (char_length(trim(name)) between 2 and 80),
  short_summary text not null,
  pathway_modes text[] not null default array['recreational', 'learning', 'professional']::text[],
  status text not null default 'draft' check (status in ('draft', 'reviewed', 'archived')),
  editor_name text not null,
  source_reference text not null,
  reviewed_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_interests_category_status
  on public.interests (category_id, status);

create table if not exists public.field_contents (
  id uuid primary key default gen_random_uuid(),
  interest_id uuid not null unique references public.interests (id) on delete cascade,
  overview text not null,
  what_practitioners_do text[] not null default array[]::text[],
  skills_to_develop text[] not null default array[]::text[],
  challenges_and_realities text[] not null default array[]::text[],
  recreational_path text not null,
  learning_path text not null,
  professional_path text not null,
  editor_name text not null,
  source_reference text not null,
  reviewed_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.interest_relationships (
  id uuid primary key default gen_random_uuid(),
  interest_id uuid not null references public.interests (id) on delete cascade,
  related_interest_id uuid not null references public.interests (id) on delete cascade,
  relationship_reason text not null,
  unique (interest_id, related_interest_id),
  check (interest_id <> related_interest_id)
);

create table if not exists public.followed_interests (
  id uuid primary key default gen_random_uuid(),
  student_account_id uuid not null references public.accounts (id) on delete cascade,
  interest_id uuid not null references public.interests (id) on delete cascade,
  exploration_goal text not null default 'exploring'
    check (exploration_goal in ('exploring', 'recreational', 'learning', 'professional')),
  alerts_enabled boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (student_account_id, interest_id)
);

create index if not exists idx_followed_interests_student
  on public.followed_interests (student_account_id, updated_at desc);

-- Triggers for updated_at
drop trigger if exists trg_interest_categories_updated_at on public.interest_categories;
create trigger trg_interest_categories_updated_at
  before update on public.interest_categories
  for each row execute function public.set_updated_at();

drop trigger if exists trg_interests_updated_at on public.interests;
create trigger trg_interests_updated_at
  before update on public.interests
  for each row execute function public.set_updated_at();

drop trigger if exists trg_field_contents_updated_at on public.field_contents;
create trigger trg_field_contents_updated_at
  before update on public.field_contents
  for each row execute function public.set_updated_at();

drop trigger if exists trg_followed_interests_updated_at on public.followed_interests;
create trigger trg_followed_interests_updated_at
  before update on public.followed_interests
  for each row execute function public.set_updated_at();

-- Row-Level Security
alter table public.interest_categories enable row level security;
alter table public.interests enable row level security;
alter table public.field_contents enable row level security;
alter table public.interest_relationships enable row level security;
alter table public.followed_interests enable row level security;

create policy "Anyone can view active interest categories"
  on public.interest_categories for select
  using (status = 'active');

create policy "Anyone can view reviewed interests"
  on public.interests for select
  using (status = 'reviewed');

create policy "Anyone can view field contents for reviewed interests"
  on public.field_contents for select
  using (
    exists (
      select 1 from public.interests i
      where i.id = field_contents.interest_id and i.status = 'reviewed'
    )
  );

create policy "Anyone can view interest relationships for reviewed interests"
  on public.interest_relationships for select
  using (
    exists (
      select 1 from public.interests i
      where i.id = interest_relationships.interest_id and i.status = 'reviewed'
    )
  );

create policy "Students can view own followed interests"
  on public.followed_interests for select
  using (auth.uid() = student_account_id);

create policy "Guardians can view linked active student followed interests"
  on public.followed_interests for select
  using (
    exists (
      select 1
      from public.guardian_student_links gsl
      where gsl.guardian_account_id = auth.uid()
        and gsl.student_account_id = followed_interests.student_account_id
        and gsl.status = 'active'
    )
  );

create policy "Students can insert own followed interests"
  on public.followed_interests for insert
  with check (auth.uid() = student_account_id);

create policy "Students can update own followed interests"
  on public.followed_interests for update
  using (auth.uid() = student_account_id)
  with check (auth.uid() = student_account_id);

create policy "Students can delete own followed interests"
  on public.followed_interests for delete
  using (auth.uid() = student_account_id);

-- Initial reviewed taxonomy seed (data-driven, idempotent)
insert into public.interest_categories (slug, name, description, sort_order, status)
values
  ('sports', 'Sports & Athletics', 'Physical play, team sports, athletics, fitness, coaching, and officiating.', 1, 'active'),
  ('music', 'Music & Singing', 'Vocal practice, instruments, songwriting, rhythm, and audio creation.', 2, 'active'),
  ('performing-arts', 'Performing Arts', 'Dance, theatre, stagecraft, and expressive movement.', 3, 'active'),
  ('creative-arts', 'Drawing, Design & Photography', 'Drawing, visual arts, graphic design, photography, and storytelling.', 4, 'active'),
  ('technology', 'Coding & Technology', 'Programming, robotics, electronics, web making, and problem solving.', 5, 'active'),
  ('gaming-industry', 'Gaming Industry', 'Game design, coding, art, sound, testing, and responsible esports.', 6, 'active'),
  ('trades-making', 'Trades & Practical Making', 'Woodworking, electronics repair, crafting, and hands-on building.', 7, 'active'),
  ('entrepreneurship', 'Entrepreneurship & Business', 'Solving everyday problems, small projects, teamwork, and finance basics.', 8, 'active'),
  ('academics', 'Academic & Research Fields', 'Science, mathematics, literature, commerce, humanities, and inquiry.', 9, 'active'),
  ('nature-communication', 'Nature, Media & Communication', 'Writing, public speaking, environmental care, and community storytelling.', 10, 'active')
on conflict (slug) do nothing;

with cat as (
  select id, slug from public.interest_categories
)
insert into public.interests (
  category_id, slug, name, short_summary, pathway_modes, status, editor_name, source_reference, reviewed_at
)
values
  (
    (select id from cat where slug = 'sports'),
    'football',
    'Football',
    'Team sport building coordination, stamina, tactical thinking, and fair play.',
    array['recreational','learning','professional']::text[],
    'reviewed',
    'Opportunity Navigator Editorial Team',
    'Curriculum Sports & Youth Physical Activity Guide (reviewed baseline)',
    '2026-11-25T00:00:00Z'
  ),
  (
    (select id from cat where slug = 'sports'),
    'athletics',
    'Athletics & Running',
    'Track and field events focusing on running technique, jumping, pacing, and personal bests.',
    array['recreational','learning','professional']::text[],
    'reviewed',
    'Opportunity Navigator Editorial Team',
    'Youth Athletics Participation Baseline',
    '2026-11-25T00:00:00Z'
  ),
  (
    (select id from cat where slug = 'music'),
    'singing',
    'Singing & Vocal Music',
    'Exploring melody, rhythm, breath control, and vocal expression across musical traditions.',
    array['recreational','learning','professional']::text[],
    'reviewed',
    'Opportunity Navigator Editorial Team',
    'Music Education Foundation Notes',
    '2026-11-25T00:00:00Z'
  ),
  (
    (select id from cat where slug = 'performing-arts'),
    'dance',
    'Dance & Movement',
    'Classical, folk, and contemporary movement styles combining rhythm, balance, and storytelling.',
    array['recreational','learning','professional']::text[],
    'reviewed',
    'Opportunity Navigator Editorial Team',
    'Performing Arts Curriculum Overview',
    '2026-11-25T00:00:00Z'
  ),
  (
    (select id from cat where slug = 'creative-arts'),
    'drawing-design',
    'Drawing & Visual Design',
    'Observational sketching, color, illustration, and visual communication on paper or screen.',
    array['recreational','learning','professional']::text[],
    'reviewed',
    'Opportunity Navigator Editorial Team',
    'Visual Arts & Design Learning Notes',
    '2026-11-25T00:00:00Z'
  ),
  (
    (select id from cat where slug = 'creative-arts'),
    'photography',
    'Photography & Visual Storytelling',
    'Framing, lighting, noticing everyday moments, and telling stories through images.',
    array['recreational','learning','professional']::text[],
    'reviewed',
    'Opportunity Navigator Editorial Team',
    'Visual Media Exploration Guide',
    '2026-11-25T00:00:00Z'
  ),
  (
    (select id from cat where slug = 'technology'),
    'coding-robotics',
    'Coding & Robotics',
    'Building small programs, interactive stories, and simple hardware projects step by step.',
    array['recreational','learning','professional']::text[],
    'reviewed',
    'Opportunity Navigator Editorial Team',
    'CS & Maker Education Baseline',
    '2026-11-25T00:00:00Z'
  ),
  (
    (select id from cat where slug = 'gaming-industry'),
    'game-design-development',
    'Game Design & Development',
    'Designing rules, worlds, characters, code, and audio to create games rather than only playing them.',
    array['recreational','learning','professional']::text[],
    'reviewed',
    'Opportunity Navigator Editorial Team',
    'Interactive Media & Game Craft Guide',
    '2026-11-25T00:00:00Z'
  ),
  (
    (select id from cat where slug = 'trades-making'),
    'practical-making',
    'Woodcraft & Practical Making',
    'Measuring, shaping, fixing, and building useful objects safely with tools and materials.',
    array['recreational','learning','professional']::text[],
    'reviewed',
    'Opportunity Navigator Editorial Team',
    'Vocational & Maker Craft Reference',
    '2026-11-25T00:00:00Z'
  ),
  (
    (select id from cat where slug = 'entrepreneurship'),
    'youth-entrepreneurship',
    'Entrepreneurship & Problem Solving',
    'Spotting community needs, prototyping simple solutions, budgeting, and presenting ideas clearly.',
    array['learning','professional']::text[],
    'reviewed',
    'Opportunity Navigator Editorial Team',
    'Student Enterprise & Financial Literacy Guide',
    '2026-11-25T00:00:00Z'
  ),
  (
    (select id from cat where slug = 'academics'),
    'science-inquiry',
    'Science & Everyday Experiments',
    'Asking testable questions, observing nature, and exploring physics, biology, and chemistry.',
    array['recreational','learning','professional']::text[],
    'reviewed',
    'Opportunity Navigator Editorial Team',
    'Inquiry-Based Science Education Guide',
    '2026-11-25T00:00:00Z'
  ),
  (
    (select id from cat where slug = 'nature-communication'),
    'storytelling-writing',
    'Writing & Storytelling',
    'Crafting stories, articles, comics, or scripts to share ideas clearly with others.',
    array['recreational','learning','professional']::text[],
    'reviewed',
    'Opportunity Navigator Editorial Team',
    'Language & Communication Exploration Notes',
    '2026-11-25T00:00:00Z'
  )
on conflict (slug) do nothing;

-- Seed field_contents for each seeded interest
with i as (select id, slug from public.interests)
insert into public.field_contents (
  interest_id, overview, what_practitioners_do, skills_to_develop, challenges_and_realities,
  recreational_path, learning_path, professional_path, editor_name, source_reference, reviewed_at
)
values
  (
    (select id from i where slug = 'football'),
    'Football blends physical fitness, teamwork, spatial awareness, and quick decision-making. You can enjoy it casually with friends in a park or train systematically with a school or community coach.',
    array['Practice ball control, passing, and movement with teammates','Warm up safely and build steady stamina','Learn rules, sportsmanship, and reading the game'],
    array['Balance and footwork','Communication with teammates','Spatial awareness and patience','Sportsmanship in wins and losses'],
    array['Outdoor practice requires proper hydration, footwear, and rest to avoid overuse injuries','Competitive academy spots are selective and take years of consistent practice'],
    'Play weekend games with friends or schoolmates purely for fun, fitness, and teamwork.',
    'Join a school team or safe local coaching session to learn rules, passing, and safe conditioning.',
    'Longer-term paths include competitive club/state trials, refereeing, sports coaching, physiotherapy, or sports management.',
    'Opportunity Navigator Editorial Team',
    'Curriculum Sports & Youth Physical Activity Guide',
    '2026-11-25T00:00:00Z'
  ),
  (
    (select id from i where slug = 'athletics'),
    'Athletics covers running, jumping, and throwing events. It teaches pacing, body awareness, and competing against your own personal best.',
    array['Practice proper warm-ups, running posture, and cooldowns','Try sprints, middle-distance runs, or long jump','Track gradual progress over weeks'],
    array['Coordination and pacing','Goal setting and consistency','Listening to your body and resting when sore'],
    array['Hard surfaces without proper shoes can strain joints','Progress happens slowly over months rather than overnight'],
    'Run in local parks or school sports days for energy and health.',
    'Work with a school PE teacher or certified track coach on safe technique and age-appropriate distances.',
    'Competitive track & field, endurance coaching, sports science, or physical education teaching.',
    'Opportunity Navigator Editorial Team',
    'Youth Athletics Participation Baseline',
    '2026-11-25T00:00:00Z'
  ),
  (
    (select id from i where slug = 'singing'),
    'Singing lets you use your voice to explore melody, emotion, rhythm, and culture—whether singing at home, in a school choir, or studying classical or contemporary music.',
    array['Warm up the voice gently without straining','Practice pitch matching, rhythm, and listening closely','Learn songs across styles you enjoy'],
    array['Active listening and ear training','Breath control and posture','Confidence performing in small groups'],
    array['Voices change naturally as you grow, so patient, strain-free practice matters','Consistent daily listening and short practice sessions matter more than loud singing'],
    'Sing along to favorite songs, join family music moments, or sing in casual school groups.',
    'Take beginner vocal lessons or join a choir to learn scales, notation/swaras, and healthy vocal habits.',
    'Performance, playback or studio recording, songwriting, choir conducting, music teaching, or audio production.',
    'Opportunity Navigator Editorial Team',
    'Music Education Foundation Notes',
    '2026-11-25T00:00:00Z'
  ),
  (
    (select id from i where slug = 'dance'),
    'Dance combines physical strength, rhythm, and creative expression across classical, folk, and modern traditions.',
    array['Practice basic footwork, posture, and rhythm counts','Stretch gently before and after sessions','Learn short choreography sequences'],
    array['Balance and flexibility','Musical timing','Memory and stage confidence'],
    array['Learning new steps takes repetition and patience','Always train with safe flooring and age-appropriate stretches'],
    'Dance for joy at home, school festivals, or community events.',
    'Attend structured classes to build technique, posture, and cultural context in one or more styles.',
    'Stage performance, choreography, dance instruction, movement therapy, or arts direction.',
    'Opportunity Navigator Editorial Team',
    'Performing Arts Curriculum Overview',
    '2026-11-25T00:00:00Z'
  ),
  (
    (select id from i where slug = 'drawing-design'),
    'Drawing and visual design help you observe closely and communicate ideas visually—from sketchbook doodles and comics to product interfaces and architecture.',
    array['Sketch everyday objects from observation','Experiment with shapes, shading, and color','Design posters, cards, or character concepts'],
    array['Visual observation','Creative iteration (trying multiple drafts)','Composition and color contrast'],
    array['Early drawings rarely match what you picture in your head—practice builds hand-eye control','Feedback helps most when focused on clarity rather than comparing yourself to others'],
    'Keep a personal sketchbook for comics, nature drawings, or relaxing creative breaks.',
    'Learn fundamentals like perspective, proportions, color theory, and beginner digital drawing tools.',
    'Illustration, graphic design, animation, UI/UX design, architecture, or industrial design.',
    'Opportunity Navigator Editorial Team',
    'Visual Arts & Design Learning Notes',
    '2026-11-25T00:00:00Z'
  ),
  (
    (select id from i where slug = 'photography'),
    'Photography is about noticing light, framing, and moments that tell a story—using even a basic camera or guardian-supervised phone.',
    array['Practice framing subjects using natural light','Compare how angles change the mood of a photo','Create small photo series around a theme'],
    array['Visual composition','Patience and observation','Editing thoughtfully without over-filtering'],
    array['Respecting people’s privacy and asking permission before photographing others is essential','Expensive gear is not required to learn strong framing'],
    'Document nature walks, pets, or family celebrations as a creative hobby.',
    'Learn exposure basics, rule of thirds, lighting, and storytelling through photo essays.',
    'Editorial/documentary photography, commercial shoots, filmmaking cinematography, or visual journalism.',
    'Opportunity Navigator Editorial Team',
    'Visual Media Exploration Guide',
    '2026-11-25T00:00:00Z'
  ),
  (
    (select id from i where slug = 'coding-robotics'),
    'Coding and robotics teach you how to break big problems into small logical steps and build interactive tools, animations, or sensor-driven projects.',
    array['Write and test small step-by-step instructions','Debug mistakes calmly when code behaves unexpectedly','Build small projects using block coding, Python, or microcontrollers'],
    array['Logical problem decomposition','Debugging and persistence','Mathematical thinking and collaboration'],
    array['Getting stuck on bugs is normal at every skill level','Balance screen time with offline sketching and planning'],
    'Build fun mini-animations, puzzle solvers, or weekend maker kits with friends.',
    'Follow structured beginner projects in block coding, HTML/CSS, Python, or safe electronics kits.',
    'Software engineering, robotics engineering, data science, cybersecurity, or civic technology.',
    'Opportunity Navigator Editorial Team',
    'CS & Maker Education Baseline',
    '2026-11-25T00:00:00Z'
  ),
  (
    (select id from i where slug = 'game-design-development'),
    'The gaming industry involves far more than playing games—it brings together game designers, programmers, 2D/3D artists, sound designers, writers, QA testers, and tournament organizers.',
    array['Analyze why a game feels fair, fun, or frustrating','Prototype card or board games on paper before coding','Build tiny playable levels and test them with friends'],
    array['Systems thinking and rule design','Storytelling and visual/audio craft','Listening to player feedback'],
    array['Making games takes teamwork across art, design, and code—not just playing games','Healthy screen habits and age-appropriate online safety are essential'],
    'Design tabletop/card games with family or mod simple beginner worlds safely.',
    'Try paper prototyping, Scratch/Godot beginner tutorials, pixel art, or sound-effect creation.',
    'Game design, gameplay programming, 3D/concept art, audio design, QA testing, or esports operations.',
    'Opportunity Navigator Editorial Team',
    'Interactive Media & Game Craft Guide',
    '2026-11-25T00:00:00Z'
  ),
  (
    (select id from i where slug = 'practical-making'),
    'Practical making covers woodworking, repair, sewing, electronics tinkering, and crafting tangible objects from raw materials.',
    array['Measure carefully before cutting or assembling','Follow tool safety rules with adult supervision','Repair broken household items or build simple organizers'],
    array['Spatial measurement and precision','Patience and safety discipline','Hands-on troubleshooting'],
    array['Tools require proper safety gear and adult supervision for younger learners','Mistakes are part of learning—measure twice, cut once'],
    'Build DIY crafts, origami engineering, or cardboard prototypes at home.',
    'Join a school maker lab or supervised workshop to learn safe hand tools and basic electronics.',
    'Carpentry, electrical/mechanical trades, product prototyping, architecture model-making, or industrial craft.',
    'Opportunity Navigator Editorial Team',
    'Vocational & Maker Craft Reference',
    '2026-11-25T00:00:00Z'
  ),
  (
    (select id from i where slug = 'youth-entrepreneurship'),
    'Entrepreneurship is about noticing a real need around you, testing a small solution, learning how costs and value work, and communicating honestly.',
    array['Interview people around you to understand a real problem','Sketch a simple product or service idea','Estimate time, materials, and costs'],
    array['Empathy and listening','Basic budgeting and math','Clear communication and teamwork'],
    array['Not every idea succeeds on the first try—small low-cost tests teach the most','Avoid spending large money or chasing quick-profit hype'],
    'Organize a school stall, book swap, or neighborhood recycling project.',
    'Participate in school innovation clubs, social-impact challenges, or financial literacy workshops.',
    'Social enterprise, small business ownership, product management, marketing, or operations.',
    'Opportunity Navigator Editorial Team',
    'Student Enterprise & Financial Literacy Guide',
    '2026-11-25T00:00:00Z'
  ),
  (
    (select id from i where slug = 'science-inquiry'),
    'Science inquiry is driven by curiosity about how the world works—testing hypotheses safely and observing evidence honestly.',
    array['Ask clear "what happens if..." questions','Record observations in a notebook','Build simple home or school lab experiments safely'],
    array['Observation and note-taking','Evidence-based reasoning','Curiosity across biology, physics, and earth science'],
    array['Real experiments often produce unexpected results—recording what actually happened is good science','Always use safe materials and follow lab/guardian supervision'],
    'Observe backyard birds, stargaze, or try safe kitchen science experiments.',
    'Join science fairs, museum workshops, and hands-on STEM clubs.',
    'Scientific research, environmental science, healthcare, engineering, or science communication.',
    'Opportunity Navigator Editorial Team',
    'Inquiry-Based Science Education Guide',
    '2026-11-25T00:00:00Z'
  ),
  (
    (select id from i where slug = 'storytelling-writing'),
    'Writing and storytelling help you organize thoughts, imagine characters, report local events, and connect with readers.',
    array['Keep a journal of ideas, dialogues, and observations','Write short stories, poems, or book reviews','Revise drafts to make ideas clearer'],
    array['Clear expression and vocabulary','Empathy for different perspectives','Editing and constructive feedback'],
    array['First drafts are meant to be messy—editing is where stories shine','Regular short reading and writing build confidence steadily'],
    'Write short stories, comics, or personal journals for enjoyment.',
    'Contribute to school newsletters, creative writing circles, or storytelling workshops.',
    'Authoring, journalism, screenwriting, publishing, scriptwriting for games, or communications.',
    'Opportunity Navigator Editorial Team',
    'Language & Communication Exploration Notes',
    '2026-11-25T00:00:00Z'
  )
on conflict (interest_id) do nothing;

-- Seed explainable related-interest links
with i as (select id, slug from public.interests)
insert into public.interest_relationships (interest_id, related_interest_id, relationship_reason)
values
  ((select id from i where slug = 'football'), (select id from i where slug = 'athletics'), 'Builds running speed, agility, and warm-up habits that support football.'),
  ((select id from i where slug = 'athletics'), (select id from i where slug = 'football'), 'Applies sprinting and endurance training in a collaborative team sport.'),
  ((select id from i where slug = 'singing'), (select id from i where slug = 'dance'), 'Both develop musical rhythm, stage presence, and expressive timing.'),
  ((select id from i where slug = 'drawing-design'), (select id from i where slug = 'game-design-development'), 'Character art, UI design, and visual worlds are key roles in making games.'),
  ((select id from i where slug = 'drawing-design'), (select id from i where slug = 'photography'), 'Both train framing, light, color, and visual storytelling.'),
  ((select id from i where slug = 'coding-robotics'), (select id from i where slug = 'game-design-development'), 'Programming logic powers game mechanics, physics, and interactive levels.'),
  ((select id from i where slug = 'coding-robotics'), (select id from i where slug = 'practical-making'), 'Combines software logic with hands-on electronics and physical prototyping.'),
  ((select id from i where slug = 'game-design-development'), (select id from i where slug = 'coding-robotics'), 'Strengthens programming skills for building interactive game systems.'),
  ((select id from i where slug = 'game-design-development'), (select id from i where slug = 'storytelling-writing'), 'World-building, dialogue, and quests rely on clear storytelling.'),
  ((select id from i where slug = 'youth-entrepreneurship'), (select id from i where slug = 'storytelling-writing'), 'Clear communication helps explain ideas and connect with communities.')
on conflict (interest_id, related_interest_id) do nothing;
