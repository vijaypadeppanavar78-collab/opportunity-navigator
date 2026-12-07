import type { AiSourceCitation } from "@/features/ai/schemas";
import { isSupabaseConfigured } from "@/lib/config/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { sanitizeRetrievedContext } from "@/server/ai/safety-guard";
import { isEffectivelyExpired } from "@/server/services/opportunity-service";
import type { GradeBand } from "@/types/domain";

export type RetrievalSupabaseLike = {
  from: (table: string) => {
    select: (columns: string) => {
      eq: (col: string, val: unknown) => PromiseLike<{
        data: unknown[] | null;
        error: { message: string } | null;
      }>;
    };
  };
};

export type RetrievedContext = {
  contextSnippets: string[];
  sources: AiSourceCitation[];
};

export async function retrieveApprovedGuidance(
  params: {
    question: string;
    gradeBand?: GradeBand;
    interestSlug?: string;
  },
  deps?: { supabase?: RetrievalSupabaseLike }
): Promise<RetrievedContext> {
  const supabase =
    deps?.supabase ??
    (isSupabaseConfigured()
      ? ((await createSupabaseServerClient()) as unknown as RetrievalSupabaseLike)
      : null);

  if (!supabase) {
    return { contextSnippets: [], sources: [] };
  }

  const [intRes, roadmapRes, oppRes] = await Promise.all([
    supabase
      .from("interests")
      .select("id, slug, name, short_summary, reviewed_at")
      .eq("status", "reviewed"),
    supabase
      .from("roadmaps")
      .select(
        "id, interest_id, grade_band, title, what_this_path_involves, practice_routine, equipment_and_cost, safety_note, reviewed_at"
      )
      .eq("status", "reviewed"),
    supabase
      .from("opportunities")
      .select(
        "id, interest_id, title, organizer_name, description, cost_summary, eligibility_summary, source_url, verification_status, deadline_at, last_checked_at, is_sample_demo"
      )
      .eq("verification_status", "verified"),
  ]);

  const tokens = params.question
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((t) => t.length >= 3);

  const interests = (intRes.data ?? []) as Array<{
    id: string;
    slug: string;
    name: string;
    short_summary: string;
    reviewed_at: string;
  }>;

  const matchedInterests = interests.filter((item) => {
    if (params.interestSlug && item.slug === params.interestSlug) return true;
    const hay = `${item.name} ${item.short_summary}`.toLowerCase();
    return tokens.some((tok) => hay.includes(tok));
  });

  const targetInterestIds = new Set(matchedInterests.map((i) => i.id));
  const contextSnippets: string[] = [];
  const sources: AiSourceCitation[] = [];

  for (const item of matchedInterests.slice(0, 3)) {
    contextSnippets.push(
      `[Field: ${sanitizeRetrievedContext(item.name)}] ${sanitizeRetrievedContext(
        item.short_summary
      )}`
    );
    sources.push({
      type: "interest",
      title: item.name,
      href: `/explore/${item.slug}`,
      lastVerifiedAt: item.reviewed_at,
    });
  }

  const roadmaps = (roadmapRes.data ?? []) as Array<{
    id: string;
    interest_id: string;
    grade_band: GradeBand;
    title: string;
    what_this_path_involves: string;
    practice_routine: string;
    equipment_and_cost: string;
    safety_note: string;
    reviewed_at: string;
  }>;

  const interestSlugById = new Map(interests.map((i) => [i.id, i.slug]));
  const matchedRoadmaps = roadmaps.filter((rm) => {
    const matchesInterest =
      targetInterestIds.size === 0 || targetInterestIds.has(rm.interest_id);
    const matchesBand = !params.gradeBand || rm.grade_band === params.gradeBand;
    if (!matchesInterest || !matchesBand) return false;
    if (targetInterestIds.size > 0) return true;
    const hay = `${rm.title} ${rm.what_this_path_involves}`.toLowerCase();
    return tokens.some((tok) => hay.includes(tok));
  });

  for (const rm of matchedRoadmaps.slice(0, 3)) {
    const slug = interestSlugById.get(rm.interest_id);
    if (!slug) continue;
    contextSnippets.push(
      `[Roadmap: ${sanitizeRetrievedContext(rm.title)}] Involves: ${sanitizeRetrievedContext(
        rm.what_this_path_involves
      )}. Routine: ${sanitizeRetrievedContext(
        rm.practice_routine
      )}. Cost: ${sanitizeRetrievedContext(
        rm.equipment_and_cost
      )}. Safety: ${sanitizeRetrievedContext(rm.safety_note)}`
    );
    sources.push({
      type: "roadmap",
      title: rm.title,
      href: `/roadmap/${slug}?gradeBand=${rm.grade_band}`,
      lastVerifiedAt: rm.reviewed_at,
    });
  }

  const opps = (oppRes.data ?? []) as Array<{
    id: string;
    interest_id: string | null;
    title: string;
    organizer_name: string;
    description: string;
    cost_summary: string;
    eligibility_summary: string;
    source_url: string;
    verification_status: "verified";
    deadline_at: string | null;
    last_checked_at: string | null;
    is_sample_demo: boolean;
  }>;

  const matchedOpps = opps.filter((opp) => {
    if (isEffectivelyExpired(opp)) return false;
    if (opp.is_sample_demo) return false; // Never recommend sample demo listings as real opportunities
    if (opp.interest_id && targetInterestIds.has(opp.interest_id)) return true;
    const hay = `${opp.title} ${opp.organizer_name} ${opp.description}`.toLowerCase();
    return tokens.some((tok) => hay.includes(tok));
  });

  for (const opp of matchedOpps.slice(0, 3)) {
    contextSnippets.push(
      `[Verified Opportunity: ${sanitizeRetrievedContext(
        opp.title
      )}] Organizer: ${sanitizeRetrievedContext(
        opp.organizer_name
      )}. Eligibility: ${sanitizeRetrievedContext(
        opp.eligibility_summary
      )}. Cost: ${sanitizeRetrievedContext(opp.cost_summary)}`
    );
    sources.push({
      type: "opportunity",
      title: opp.title,
      href: `/opportunities/${opp.id}`,
      lastVerifiedAt: opp.last_checked_at,
    });
  }

  return { contextSnippets, sources };
}
