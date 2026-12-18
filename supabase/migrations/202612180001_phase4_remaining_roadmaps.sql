-- Add reviewed grade-aware roadmaps, beginner steps, and revision history
-- for the remaining 7 interests so every Explore field has a live roadmap.

with i as (select id, slug from public.interests)
insert into public.roadmaps (
  interest_id, grade_band, stage, version, title, what_this_path_involves,
  practice_routine, equipment_and_cost, safety_note, guardian_discussion_prompts,
  status, editor_name, source_reference, revision_note, reviewed_at
)
values
  -- Athletics & Running
  (
    (select id from i where slug = 'athletics'),
    'early_primary', 'beginner', 1,
    'Movement, Sprints & Playful Running (Grades 1–5)',
    'Building balance, playful agility games, short relays, and basic jumping coordination in safe open areas.',
    '2–3 short 20-minute outdoor play sessions per week with warm-up and water breaks.',
    'Comfortable running shoes and breathable clothes; school ground or local park.',
    'Run on even, safe surfaces with adult supervision; stop immediately if you feel dizzy or sore.',
    array['Ask your guardian which park or school track is safest for short runs.', 'Check that your shoes fit well and carry water before outdoor play.'],
    'reviewed', 'Opportunity Navigator Editorial Team', 'Youth Athletics Participation Baseline', 'Added reviewed pilot release for Athletics', '2026-12-18T00:00:00Z'
  ),
  (
    (select id from i where slug = 'athletics'),
    'middle_school', 'beginner', 1,
    'Track Technique, Pacing & Jumps (Grades 6–8)',
    'Learning proper running posture, pacing short and middle distances, warm-up drills, and basic long-jump form.',
    '3 sessions per week (35–40 minutes): dynamic warm-up, stride/pacing drills, and cooldown stretches.',
    'Cushioned running shoes; school PE ground or public stadium track (usually free or low-cost).',
    'Avoid increasing weekly running distance too fast; include at least 2 rest days and check with a PE teacher or doctor for shin or knee pain.',
    array['Talk with a guardian about balancing morning or evening track practice with homework and sleep.', 'Ask your school PE teacher about safe warm-up and cooldown routines.'],
    'reviewed', 'Opportunity Navigator Editorial Team', 'Youth Athletics Participation Baseline', 'Added reviewed pilot release for Athletics', '2026-12-18T00:00:00Z'
  ),
  (
    (select id from i where slug = 'athletics'),
    'high_school', 'beginner', 1,
    'Event Foundations, Conditioning & Sports Science (Grades 9–12)',
    'Focusing on chosen track/field events, recovery habits, hydration literacy, and exploring coaching or officiating.',
    '3–4 structured sessions per week combining technique, gradual pacing, and mobility recovery.',
    'Surface-appropriate running shoes and optional district/school athletic meet entry.',
    'Never follow extreme dieting or unverified supplement advice; train under a certified coach or PE instructor.',
    array['Discuss balancing school exams with consistent training and recovery sleep.', 'Explore related roles such as athletics officiating, physiotherapy, or sports science.'],
    'reviewed', 'Opportunity Navigator Editorial Team', 'Youth Athletics Participation Baseline', 'Added reviewed pilot release for Athletics', '2026-12-18T00:00:00Z'
  ),
  -- Dance & Movement
  (
    (select id from i where slug = 'dance'),
    'early_primary', 'beginner', 1,
    'Rhythm, Posture & Joyful Movement (Grades 1–5)',
    'Clapping beats, exploring folk and simple creative movements, and building balance and coordination.',
    '15–20 minutes, 3 times a week dancing along to music in a clear, safe room.',
    'No special equipment needed; comfortable clothes and bare feet or flat shoes on a non-slip floor.',
    'Clear furniture or slippery rugs before dancing; never force splits or extreme stretches.',
    array['Ask family members to share traditional or folk music you can move to together.', 'Check if your school offers a beginner dance or movement club.'],
    'reviewed', 'Opportunity Navigator Editorial Team', 'Performing Arts Curriculum Overview', 'Added reviewed pilot release for Dance', '2026-12-18T00:00:00Z'
  ),
  (
    (select id from i where slug = 'dance'),
    'middle_school', 'beginner', 1,
    'Footwork, Timing & Choreography Basics (Grades 6–8)',
    'Learning rhythm counts, foundational steps in classical, folk, or contemporary styles, and short group routines.',
    '25–30 minutes, 3–4 days a week including 5 minutes of gentle joint warm-ups and cooldown.',
    'Comfortable practice wear and water; community or school classes vary in fee.',
    'Warm up ankles and knees before jumps; always train on supportive, non-slippery flooring.',
    array['Talk about which dance styles interest you most: classical, folk, hip-hop, or contemporary.', 'Review class schedules and instructor safety practices with a guardian.'],
    'reviewed', 'Opportunity Navigator Editorial Team', 'Performing Arts Curriculum Overview', 'Added reviewed pilot release for Dance', '2026-12-18T00:00:00Z'
  ),
  (
    (select id from i where slug = 'dance'),
    'high_school', 'beginner', 1,
    'Expression, Choreography & Stage Craft (Grades 9–12)',
    'Refining technique, creating short original choreography pieces, stage confidence, and learning arts production roles.',
    '30–45 minutes, 4 days a week pairing technique drills with choreography practice.',
    'Practice space with mirror/audio; optional local studio or school cultural festival participation.',
    'Prioritize rest for sore joints and consult a qualified teacher or physiotherapist for persistent strain.',
    array['Discuss balancing rehearsals with academic priorities.', 'Explore behind-the-scenes roles too, like stage lighting, costume design, or arts direction.'],
    'reviewed', 'Opportunity Navigator Editorial Team', 'Performing Arts Curriculum Overview', 'Added reviewed pilot release for Dance', '2026-12-18T00:00:00Z'
  ),
  -- Photography & Visual Storytelling
  (
    (select id from i where slug = 'photography'),
    'early_primary', 'beginner', 1,
    'Noticing Light & Framing (Grades 1–5)',
    'Observing shapes, shadows, colors, and taking simple nature or object photos with a guardian.',
    '1–2 short 15-minute photo walks per week with a parent or guardian.',
    'Any shared family phone or basic digital camera—no expensive gear required.',
    'Always stay with a guardian outdoors and ask permission before photographing people.',
    array['Go on a short weekend walk with a guardian to take 5 photos of interesting colors or shadows.', 'Talk about why asking permission before taking someone’s photo matters.'],
    'reviewed', 'Opportunity Navigator Editorial Team', 'Visual Media Exploration Guide', 'Added reviewed pilot release for Photography', '2026-12-18T00:00:00Z'
  ),
  (
    (select id from i where slug = 'photography'),
    'middle_school', 'beginner', 1,
    'Composition, Angles & Photo Stories (Grades 6–8)',
    'Practicing rule of thirds, natural window lighting, foreground/background depth, and 4-photo mini-stories.',
    '25 minutes, 2–3 times a week practicing one composition theme at a time.',
    'Shared phone camera or entry-level camera; free built-in crop/light tools.',
    'Respect privacy and never upload photos of classmates or home locations publicly without guardian consent.',
    array['Choose a safe local topic—like plants, crafts, or books—for a 4-photo story.', 'Review privacy rules together before posting or sharing any photos online.'],
    'reviewed', 'Opportunity Navigator Editorial Team', 'Visual Media Exploration Guide', 'Added reviewed pilot release for Photography', '2026-12-18T00:00:00Z'
  ),
  (
    (select id from i where slug = 'photography'),
    'high_school', 'beginner', 1,
    'Exposure Basics, Editing & Visual Journalism (Grades 9–12)',
    'Understanding shutter speed, aperture, ISO concepts, thoughtful editing, and documentary or editorial series.',
    '30–40 minutes, 3 days a week shooting small assignments and reviewing framing choices.',
    'Phone camera with manual mode or borrowed DSLR/mirrorless camera; free open-source editors like Darktable/GIMP.',
    'Stay aware of surroundings when shooting outdoors and follow consent and copyright ethics.',
    array['Discuss photography roles in journalism, documentary work, science, and design.', 'Compare free learning resources before paying for any camera gear or workshops.'],
    'reviewed', 'Opportunity Navigator Editorial Team', 'Visual Media Exploration Guide', 'Added reviewed pilot release for Photography', '2026-12-18T00:00:00Z'
  ),
  -- Woodcraft & Practical Making
  (
    (select id from i where slug = 'practical-making'),
    'early_primary', 'beginner', 1,
    'Cardboard Engineering & Safe Measuring (Grades 1–5)',
    'Measuring with a ruler, folding, joining cardboard or craft sticks, and building simple useful organizers.',
    '20–25 minutes, 2 times a week at a clean table with adult help.',
    'Ruler, pencil, cardboard boxes, tape, glue, and child-safe scissors.',
    'Always use age-appropriate scissors/tools under adult supervision; never use sharp knives or power tools alone.',
    array['Ask a guardian to save clean cardboard boxes for a weekend organizer project.', 'Practice measuring twice before cutting anything.'],
    'reviewed', 'Opportunity Navigator Editorial Team', 'Vocational & Maker Craft Reference', 'Added reviewed pilot release for Practical Making', '2026-12-18T00:00:00Z'
  ),
  (
    (select id from i where slug = 'practical-making'),
    'middle_school', 'beginner', 1,
    'Hand Tools, Repair & Model Building (Grades 6–8)',
    'Learning accurate measurement, safe hand-tool handling, simple household repairs, and basic electronics kits.',
    '30 minutes, 2–3 times a week working on small finishable builds.',
    'Basic measuring tape, screwdriver set, glue, scrap wood/cardboard, or school tinkering lab tools.',
    'Wear safety glasses when cutting or sanding and work only with supervised, well-maintained tools.',
    array['Ask if your school has a craft room or Atal Tinkering Lab you can join.', 'Review basic tool and electrical safety rules with a guardian before starting.'],
    'reviewed', 'Opportunity Navigator Editorial Team', 'Vocational & Maker Craft Reference', 'Added reviewed pilot release for Practical Making', '2026-12-18T00:00:00Z'
  ),
  (
    (select id from i where slug = 'practical-making'),
    'high_school', 'beginner', 1,
    'Prototyping, Craftsmanship & Vocational Routes (Grades 9–12)',
    'Planning dimensioned drawings, selecting materials, repairing everyday devices safely, and exploring skilled trades or industrial design.',
    '40 minutes, 3 days a week documenting measurements, prototypes, and fixes.',
    'Shared workshop tools, multimeter/basic hand tools via school or community maker space.',
    'Follow strict electrical, dust-mask, and eye-protection guidelines; never work on live mains wiring.',
    array['Talk with a guardian about vocational ITIs, polytechnics, architecture, and product prototyping paths.', 'Look for supervised local repair cafes or school maker clubs.'],
    'reviewed', 'Opportunity Navigator Editorial Team', 'Vocational & Maker Craft Reference', 'Added reviewed pilot release for Practical Making', '2026-12-18T00:00:00Z'
  ),
  -- Entrepreneurship & Problem Solving
  (
    (select id from i where slug = 'youth-entrepreneurship'),
    'early_primary', 'beginner', 1,
    'Spotting Everyday Needs & Sharing Ideas (Grades 1–5)',
    'Noticing small problems at home or school, sketching helpful solutions, and learning basic coin/budget counting.',
    '15–20 minutes, 2 times a week brainstorming and sketching simple ideas.',
    'Paper, markers, and optional play money or recycled craft materials.',
    'Keep projects playful and zero-cost; never collect money or personal data from strangers.',
    array['Ask a guardian about a small household chore or organization problem you could design a helper for.', 'Practice explaining your idea in 3 clear sentences at the dinner table.'],
    'reviewed', 'Opportunity Navigator Editorial Team', 'Student Enterprise & Financial Literacy Guide', 'Added reviewed pilot release for Entrepreneurship', '2026-12-18T00:00:00Z'
  ),
  (
    (select id from i where slug = 'youth-entrepreneurship'),
    'middle_school', 'beginner', 1,
    'Customer Listening, Prototyping & Mini-Budgets (Grades 6–8)',
    'Asking classmates or family what they need, building low-cost paper prototypes, and calculating simple costs vs. value.',
    '25–30 minutes, 2–3 days a week testing small school/club initiatives.',
    'Notebook, spreadsheet/paper ledger—zero startup capital needed.',
    'Never spend personal savings on unverified "get-rich-quick" schemes; test ideas safely within school or family settings.',
    array['Discuss how everyday local shops or services solve problems for customers.', 'Ask a guardian or teacher before running any school stall or community swap.'],
    'reviewed', 'Opportunity Navigator Editorial Team', 'Student Enterprise & Financial Literacy Guide', 'Added reviewed pilot release for Entrepreneurship', '2026-12-18T00:00:00Z'
  ),
  (
    (select id from i where slug = 'youth-entrepreneurship'),
    'high_school', 'beginner', 1,
    'Social Ventures, Validation & Pitch Clarity (Grades 9–12)',
    'Validating real community needs, estimating unit economics, working in teams, and presenting honest project pitches.',
    '35–45 minutes, 3 days a week iterating on a small school, community, or digital micro-project.',
    'Notebook and free spreadsheet/presentation tools.',
    'Protect privacy and obtain guardian consent before joining external hackathons, pitch events, or handling payments.',
    array['Compare entrepreneurship, product management, finance, and social-sector roles.', 'Verify any external competition or incubator legitimacy with a guardian or teacher.'],
    'reviewed', 'Opportunity Navigator Editorial Team', 'Student Enterprise & Financial Literacy Guide', 'Added reviewed pilot release for Entrepreneurship', '2026-12-18T00:00:00Z'
  ),
  -- Science & Everyday Experiments
  (
    (select id from i where slug = 'science-inquiry'),
    'early_primary', 'beginner', 1,
    'Nature Observation & Curiosity Notebooks (Grades 1–5)',
    'Asking "why" questions about plants, weather, floating/sinking, and recording simple drawings or notes.',
    '15–20 minutes, 2–3 times a week observing backyard nature or safe kitchen mixtures.',
    'Notebook, magnifying glass (optional), water, leaves, and household cups.',
    'Do all kitchen or outdoor observations with an adult; never taste or mix unknown liquids or cleaners.',
    array['Start a small nature notebook together to track birds, clouds, or growing seeds.', 'Ask a guardian to help test safe kitchen questions like floating vs. sinking objects.'],
    'reviewed', 'Opportunity Navigator Editorial Team', 'Inquiry-Based Science Education Guide', 'Added reviewed pilot release for Science Inquiry', '2026-12-18T00:00:00Z'
  ),
  (
    (select id from i where slug = 'science-inquiry'),
    'middle_school', 'beginner', 1,
    'Fair Tests, Hypotheses & Science Fairs (Grades 6–8)',
    'Designing controlled experiments (changing one variable at a time), measuring results, and explaining what happened honestly.',
    '25–30 minutes, 3 days a week planning, testing, and logging observations.',
    'Notebook, ruler/timer, and school lab or safe household materials.',
    'Follow school lab safety rules and guardian supervision; wear eye protection when required.',
    array['Talk about a science fair question where even a surprising result teaches something useful.', 'Visit a local science museum or library science section together.'],
    'reviewed', 'Opportunity Navigator Editorial Team', 'Inquiry-Based Science Education Guide', 'Added reviewed pilot release for Science Inquiry', '2026-12-18T00:00:00Z'
  ),
  (
    (select id from i where slug = 'science-inquiry'),
    'high_school', 'beginner', 1,
    'Experimental Design, Data Literacy & Research Paths (Grades 9–12)',
    'Reading introductory science articles, analyzing data tables/graphs, and exploring research, healthcare, climate, or lab careers.',
    '35–45 minutes, 3–4 days a week pairing small experiments or data analysis with clear write-ups.',
    'Notebook, free graphing tools, and school/library science resources.',
    'Never attempt unsafe chemical, electrical, or biological experiments at home; work within supervised school labs.',
    array['Explore diverse science paths beyond one exam—research, ecology, lab tech, public health, and science writing.', 'Discuss safe lab mentorship or science exhibition opportunities at school.'],
    'reviewed', 'Opportunity Navigator Editorial Team', 'Inquiry-Based Science Education Guide', 'Added reviewed pilot release for Science Inquiry', '2026-12-18T00:00:00Z'
  ),
  -- Writing & Storytelling
  (
    (select id from i where slug = 'storytelling-writing'),
    'early_primary', 'beginner', 1,
    'Story Ideas, Pictures & Read-Alouds (Grades 1–5)',
    'Making up characters, comic strips, and short 4-sentence stories from everyday imagination.',
    '15 minutes, 3 times a week drawing and writing short story ideas.',
    'Notebook or loose sheets and pencils/crayons.',
    'Keep writing playful—spelling mistakes are completely fine in early drafts.',
    array['Take turns inventing a bedtime or weekend story where each person adds two sentences.', 'Visit a local or school library to explore different storybooks.'],
    'reviewed', 'Opportunity Navigator Editorial Team', 'Language & Communication Exploration Notes', 'Added reviewed pilot release for Writing', '2026-12-18T00:00:00Z'
  ),
  (
    (select id from i where slug = 'storytelling-writing'),
    'middle_school', 'beginner', 1,
    'Characters, Dialogue & Revision Habits (Grades 6–8)',
    'Writing short scenes, school newsletter pieces, book reviews, and practicing editing a rough draft for clarity.',
    '20–25 minutes, 3–4 days a week mixing freewriting with reading good stories.',
    'Notebook or shared word processor.',
    'Do not include real classmates’ private details or identifying info in stories shared publicly.',
    array['Discuss what makes your favorite book or movie character feel believable.', 'Ask a guardian or language teacher for kind, specific feedback on one short paragraph.'],
    'reviewed', 'Opportunity Navigator Editorial Team', 'Language & Communication Exploration Notes', 'Added reviewed pilot release for Writing', '2026-12-18T00:00:00Z'
  ),
  (
    (select id from i where slug = 'storytelling-writing'),
    'high_school', 'beginner', 1,
    'Long-Form Craft, Journalism & Narrative Design (Grades 9–12)',
    'Exploring essays, fiction, journalism, scriptwriting, and game narrative design through structured drafting and revision.',
    '30–40 minutes, 4 days a week reading closely and revising short pieces.',
    'Notebook and free writing tools; school magazine or community publications.',
    'Verify facts before publishing journalistic pieces and get guardian approval before submitting to external public platforms.',
    array['Explore writing careers in journalism, publishing, filmmaking, technical writing, and game narrative.', 'Review submission terms and safety guidelines before entering external writing contests.'],
    'reviewed', 'Opportunity Navigator Editorial Team', 'Language & Communication Exploration Notes', 'Added reviewed pilot release for Writing', '2026-12-18T00:00:00Z'
  )
on conflict (interest_id, grade_band, stage, version) do nothing;

-- Seed 3 beginner steps for every roadmap that does not have steps yet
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

-- Seed initial revision history for every roadmap missing revision history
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
