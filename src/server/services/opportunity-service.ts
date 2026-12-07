import type {
  OpportunityFilterInput,
  ReportOpportunityInput,
  SaveOpportunityInput,
  SubmitOpportunityInput,
  VerifyOpportunityInput,
} from "@/features/opportunities/schemas";
import { assertAllowedRole } from "@/lib/auth/permissions";
import { isSupabaseConfigured } from "@/lib/config/env";
import { AppError } from "@/lib/errors/app-error";
import { logger } from "@/lib/logging/logger";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type {
  GradeBand,
  OpportunityCostType,
  OpportunityMode,
  OpportunitySummary,
  SavedApplicationStatus,
  SavedOpportunityItem,
  SessionUser,
  VerificationStatus,
} from "@/types/domain";

export type OppQueryResult<T = unknown> = Promise<{
  data: T | null;
  error: { message: string } | null;
}>;

export interface OppFilterChain extends PromiseLike<{
  data: unknown[] | null;
  error: { message: string } | null;
}> {
  in?: (col: string, vals: unknown[]) => OppFilterChain;
  eq?: (col: string, val: unknown) => OppFilterChain;
  order?: (
    col: string,
    opts: { ascending: boolean }
  ) => OppQueryResult<unknown[]>;
  maybeSingle?: <T>() => OppQueryResult<T>;
}

export type OpportunitySupabaseLike = {
  from: (table: string) => {
    select: (columns: string) => {
      in?: (col: string, vals: unknown[]) => OppFilterChain;
      eq: (col: string, val: unknown) => OppFilterChain;
    };
    insert: (values: Record<string, unknown> | Array<Record<string, unknown>>) => {
      select?: (columns: string) => {
        single: <T>() => OppQueryResult<T>;
      };
    } & PromiseLike<{ error: { message: string } | null }>;
    upsert: (
      values: Record<string, unknown>,
      opts?: { onConflict?: string }
    ) => {
      select: (columns: string) => {
        single: <T>() => OppQueryResult<T>;
      };
    };
    update: (values: Record<string, unknown>) => {
      eq: (col: string, val: unknown) => {
        select: (columns: string) => {
          single: <T>() => OppQueryResult<T>;
        };
      };
    };
    delete: () => {
      eq: (col: string, val: unknown) => {
        eq: (col: string, val: unknown) => Promise<{ error: { message: string } | null }>;
      };
    };
  };
};

type OpportunityRow = {
  id: string;
  interest_id: string | null;
  title: string;
  organizer_name: string;
  description: string;
  mode: OpportunityMode;
  city_region: string;
  age_min: number | null;
  age_max: number | null;
  grade_bands: GradeBand[];
  cost_type: OpportunityCostType;
  cost_summary: string;
  eligibility_summary: string;
  application_url: string | null;
  source_url: string;
  source_label: string;
  is_government_programme: boolean;
  is_sample_demo: boolean;
  is_sponsored: boolean;
  deadline_at: string | null;
  verification_status: VerificationStatus;
  last_checked_at: string | null;
  next_review_at: string | null;
};

type SavedRow = {
  id: string;
  opportunity_id: string;
  application_status: SavedApplicationStatus;
  notes: string;
  updated_at: string;
};

type InterestLookup = {
  id: string;
  slug: string;
  name: string;
};

const PUBLIC_STATUSES: VerificationStatus[] = ["verified", "needs_update", "expired"];

export function isEffectivelyExpired(
  row: Pick<OpportunityRow, "verification_status" | "deadline_at">,
  nowMs = Date.now()
): boolean {
  if (row.verification_status === "expired") return true;
  if (!row.deadline_at) return false;
  const deadlineMs = Date.parse(row.deadline_at);
  return !Number.isNaN(deadlineMs) && deadlineMs < nowMs;
}

function mapOpportunityRow(
  row: OpportunityRow,
  interestMap: Map<string, InterestLookup>,
  savedMap: Map<string, SavedRow>,
  nowMs = Date.now()
): OpportunitySummary {
  const interest = row.interest_id ? interestMap.get(row.interest_id) : undefined;
  const saved = savedMap.get(row.id);
  const expired = isEffectivelyExpired(row, nowMs);

  return {
    id: row.id,
    interestId: row.interest_id,
    interestSlug: interest?.slug ?? null,
    interestName: interest?.name ?? null,
    title: row.title,
    organizerName: row.organizer_name,
    description: row.description,
    mode: row.mode,
    cityRegion: row.city_region,
    ageMin: row.age_min,
    ageMax: row.age_max,
    gradeBands: row.grade_bands ?? [],
    costType: row.cost_type,
    costSummary: row.cost_summary,
    eligibilitySummary: row.eligibility_summary,
    applicationUrl: row.application_url,
    sourceUrl: row.source_url,
    sourceLabel: row.source_label,
    isGovernmentProgramme: row.is_government_programme,
    isSampleDemo: row.is_sample_demo,
    isSponsored: row.is_sponsored,
    deadlineAt: row.deadline_at,
    verificationStatus: expired ? "expired" : row.verification_status,
    effectiveExpired: expired,
    lastCheckedAt: row.last_checked_at,
    nextReviewAt: row.next_review_at,
    isSaved: Boolean(saved),
    savedStatus: saved?.application_status ?? null,
  };
}

async function getReadableClient(
  provided?: OpportunitySupabaseLike
): Promise<OpportunitySupabaseLike | null> {
  if (provided) return provided;
  if (!isSupabaseConfigured()) return null;
  return (await createSupabaseServerClient()) as unknown as OpportunitySupabaseLike;
}

function getAdminWriteClient(provided?: OpportunitySupabaseLike): OpportunitySupabaseLike {
  if (provided) return provided;
  if (!isSupabaseConfigured()) {
    throw new AppError({
      code: "CONFIGURATION_ERROR",
      message: "Database service is not configured yet.",
    });
  }
  return createSupabaseAdminClient() as unknown as OpportunitySupabaseLike;
}

export async function listOpportunities(
  filters: OpportunityFilterInput,
  sessionUser: SessionUser | null,
  deps?: { supabase?: OpportunitySupabaseLike; nowMs?: number }
): Promise<{
  configured: boolean;
  opportunities: OpportunitySummary[];
  interests: InterestLookup[];
}> {
  const supabase = await getReadableClient(deps?.supabase);
  if (!supabase) {
    return { configured: false, opportunities: [], interests: [] };
  }

  const oppSelect = supabase
    .from("opportunities")
    .select(
      "id, interest_id, title, organizer_name, description, mode, city_region, age_min, age_max, grade_bands, cost_type, cost_summary, eligibility_summary, application_url, source_url, source_label, is_government_programme, is_sample_demo, is_sponsored, deadline_at, verification_status, last_checked_at, next_review_at"
    );

  const oppQuery = oppSelect.in
    ? oppSelect.in("verification_status", PUBLIC_STATUSES)
    : oppSelect.eq("verification_status", "verified");

  const [oppRes, intRes] = await Promise.all([
    oppQuery.order
      ? oppQuery.order("created_at", { ascending: false })
      : oppQuery,
    supabase
      .from("interests")
      .select("id, slug, name")
      .eq("status", "reviewed"),
  ]);

  if (oppRes.error) {
    throw new AppError({
      code: "DEPENDENCY_UNAVAILABLE",
      message: "Unable to load opportunities right now.",
    });
  }

  const interests = (intRes.data ?? []) as InterestLookup[];
  const interestMap = new Map(interests.map((i) => [i.id, i]));

  const savedMap = new Map<string, SavedRow>();
  if (sessionUser) {
    const savedRes = await supabase
      .from("saved_opportunities")
      .select("id, opportunity_id, application_status, notes, updated_at")
      .eq("student_account_id", sessionUser.id);
    if (!savedRes.error && Array.isArray(savedRes.data)) {
      for (const row of savedRes.data as SavedRow[]) {
        savedMap.set(row.opportunity_id, row);
      }
    }
  }

  const nowMs = deps?.nowMs ?? Date.now();
  const qLower = filters.q.toLowerCase();
  const opportunities: OpportunitySummary[] = [];

  for (const row of (oppRes.data ?? []) as OpportunityRow[]) {
    if (!PUBLIC_STATUSES.includes(row.verification_status)) continue;

    const item = mapOpportunityRow(row, interestMap, savedMap, nowMs);
    if (!filters.includeExpired && item.effectiveExpired) continue;
    if (filters.interest && item.interestSlug !== filters.interest) continue;
    if (filters.mode && item.mode !== filters.mode) continue;
    if (filters.costType && item.costType !== filters.costType) continue;
    if (
      filters.gradeBand &&
      !item.gradeBands.includes(filters.gradeBand as GradeBand)
    ) {
      continue;
    }
    if (qLower) {
      const haystack = `${item.title} ${item.organizerName} ${item.description} ${item.cityRegion} ${item.interestName ?? ""}`.toLowerCase();
      if (!haystack.includes(qLower)) continue;
    }

    opportunities.push(item);
  }

  return {
    configured: true,
    opportunities,
    interests,
  };
}

export async function getOpportunityDetail(
  id: string,
  sessionUser: SessionUser | null,
  deps?: { supabase?: OpportunitySupabaseLike; nowMs?: number }
): Promise<{
  configured: boolean;
  opportunity: OpportunitySummary | null;
  savedNote: string;
}> {
  const supabase = await getReadableClient(deps?.supabase);
  if (!supabase) {
    return { configured: false, opportunity: null, savedNote: "" };
  }

  const oppQuery = supabase
    .from("opportunities")
    .select(
      "id, interest_id, title, organizer_name, description, mode, city_region, age_min, age_max, grade_bands, cost_type, cost_summary, eligibility_summary, application_url, source_url, source_label, is_government_programme, is_sample_demo, is_sponsored, deadline_at, verification_status, last_checked_at, next_review_at"
    )
    .eq("id", id);

  const oppRes = oppQuery.maybeSingle
    ? await oppQuery.maybeSingle<OpportunityRow>()
    : { data: null, error: null };

  if (oppRes.error || !oppRes.data) {
    return { configured: true, opportunity: null, savedNote: "" };
  }

  if (!PUBLIC_STATUSES.includes(oppRes.data.verification_status)) {
    return { configured: true, opportunity: null, savedNote: "" };
  }

  const intRes = await supabase
    .from("interests")
    .select("id, slug, name")
    .eq("status", "reviewed");
  const interestMap = new Map(
    ((intRes.data ?? []) as InterestLookup[]).map((i) => [i.id, i])
  );

  const savedMap = new Map<string, SavedRow>();
  let savedNote = "";
  if (sessionUser) {
    const savedQuery = supabase
      .from("saved_opportunities")
      .select("id, opportunity_id, application_status, notes, updated_at")
      .eq("student_account_id", sessionUser.id);
    const savedRes = savedQuery.eq
      ? await savedQuery.eq("opportunity_id", id).maybeSingle!<SavedRow>()
      : { data: null, error: null };
    if (!savedRes.error && savedRes.data) {
      savedMap.set(id, savedRes.data);
      savedNote = savedRes.data.notes ?? "";
    }
  }

  return {
    configured: true,
    opportunity: mapOpportunityRow(oppRes.data, interestMap, savedMap, deps?.nowMs),
    savedNote,
  };
}

export async function saveOrUpdateOpportunity(
  sessionUser: SessionUser,
  opportunityId: string,
  input: SaveOpportunityInput,
  deps?: { supabase?: OpportunitySupabaseLike }
): Promise<SavedRow> {
  if (sessionUser.account.status !== "active") {
    throw new AppError({ code: "FORBIDDEN", message: "Your account is not active." });
  }

  const supabase =
    deps?.supabase ??
    ((await createSupabaseServerClient()) as unknown as OpportunitySupabaseLike);

  const checkQuery = supabase
    .from("opportunities")
    .select("id, verification_status")
    .eq("id", opportunityId);

  const checkRes = checkQuery.maybeSingle
    ? await checkQuery.maybeSingle<{ id: string; verification_status: VerificationStatus }>()
    : { data: null, error: null };

  if (
    checkRes.error ||
    !checkRes.data ||
    !PUBLIC_STATUSES.includes(checkRes.data.verification_status)
  ) {
    throw new AppError({
      code: "NOT_FOUND",
      message: "Opportunity is not available to save.",
    });
  }

  const res = await supabase
    .from("saved_opportunities")
    .upsert(
      {
        student_account_id: sessionUser.id,
        opportunity_id: opportunityId,
        application_status: input.applicationStatus,
        notes: input.notes,
      },
      { onConflict: "student_account_id,opportunity_id" }
    )
    .select("id, opportunity_id, application_status, notes, updated_at")
    .single<SavedRow>();

  if (res.error || !res.data) {
    throw new AppError({
      code: "DEPENDENCY_UNAVAILABLE",
      message: "Could not save this opportunity right now.",
    });
  }

  logger.info("opportunities.saved", {
    accountId: sessionUser.id,
    opportunityId,
    applicationStatus: input.applicationStatus,
  });

  return res.data;
}

export async function unsaveOpportunity(
  sessionUser: SessionUser,
  opportunityId: string,
  deps?: { supabase?: OpportunitySupabaseLike }
): Promise<void> {
  const supabase =
    deps?.supabase ??
    ((await createSupabaseServerClient()) as unknown as OpportunitySupabaseLike);

  const res = await supabase
    .from("saved_opportunities")
    .delete()
    .eq("student_account_id", sessionUser.id)
    .eq("opportunity_id", opportunityId);

  if (res.error) {
    throw new AppError({
      code: "DEPENDENCY_UNAVAILABLE",
      message: "Could not remove saved opportunity right now.",
    });
  }
}

export async function listSavedOpportunities(
  sessionUser: SessionUser,
  deps?: { supabase?: OpportunitySupabaseLike }
): Promise<SavedOpportunityItem[]> {
  const supabase = await getReadableClient(deps?.supabase);
  if (!supabase) return [];

  const savedQuery = supabase
    .from("saved_opportunities")
    .select("id, opportunity_id, application_status, notes, updated_at")
    .eq("student_account_id", sessionUser.id);

  const savedRes = savedQuery.order
    ? await savedQuery.order("updated_at", { ascending: false })
    : await savedQuery;

  if (savedRes.error) {
    throw new AppError({
      code: "DEPENDENCY_UNAVAILABLE",
      message: "Unable to load saved opportunities.",
    });
  }

  const savedRows = (savedRes.data ?? []) as SavedRow[];
  if (savedRows.length === 0) return [];

  const oppSelect = supabase
    .from("opportunities")
    .select(
      "id, interest_id, title, organizer_name, description, mode, city_region, age_min, age_max, grade_bands, cost_type, cost_summary, eligibility_summary, application_url, source_url, source_label, is_government_programme, is_sample_demo, is_sponsored, deadline_at, verification_status, last_checked_at, next_review_at"
    );
  const oppQuery = oppSelect.in
    ? oppSelect.in("verification_status", PUBLIC_STATUSES)
    : oppSelect.eq("verification_status", "verified");

  const [oppRes, intRes] = await Promise.all([
    oppQuery,
    supabase.from("interests").select("id, slug, name").eq("status", "reviewed"),
  ]);

  const interestMap = new Map(
    ((intRes.data ?? []) as InterestLookup[]).map((i) => [i.id, i])
  );
  const savedMap = new Map(savedRows.map((s) => [s.opportunity_id, s]));
  const oppMap = new Map(
    ((oppRes.data ?? []) as OpportunityRow[]).map((o) => [o.id, o])
  );

  const items: SavedOpportunityItem[] = [];
  for (const row of savedRows) {
    const opp = oppMap.get(row.opportunity_id);
    if (!opp) continue;
    items.push({
      id: row.id,
      opportunityId: row.opportunity_id,
      applicationStatus: row.application_status,
      notes: row.notes,
      updatedAt: row.updated_at,
      opportunity: mapOpportunityRow(opp, interestMap, savedMap),
    });
  }

  return items;
}

export async function reportOpportunity(
  sessionUser: SessionUser,
  opportunityId: string,
  input: ReportOpportunityInput,
  deps?: { supabase?: OpportunitySupabaseLike }
): Promise<void> {
  const supabase =
    deps?.supabase ??
    ((await createSupabaseServerClient()) as unknown as OpportunitySupabaseLike);

  const res = await supabase.from("user_reports").insert({
    reporter_account_id: sessionUser.id,
    target_type: "opportunity",
    target_id: opportunityId,
    reason_category: input.reasonCategory,
    details: input.details,
    status: "open",
  });

  if (res.error) {
    throw new AppError({
      code: "DEPENDENCY_UNAVAILABLE",
      message: "Could not submit your report right now.",
    });
  }

  logger.info("opportunities.reported", {
    accountId: sessionUser.id,
    opportunityId,
    reasonCategory: input.reasonCategory,
  });
}

export async function submitProviderOpportunity(
  providerUser: SessionUser,
  input: SubmitOpportunityInput,
  deps?: { supabase?: OpportunitySupabaseLike }
): Promise<{ id: string; verificationStatus: VerificationStatus }> {
  assertAllowedRole(providerUser, ["provider", "mentor", "admin"]);

  const supabase =
    deps?.supabase ??
    ((await createSupabaseServerClient()) as unknown as OpportunitySupabaseLike);

  // Providers cannot self-verify: always insert as 'submitted'.
  const res = await supabase
    .from("opportunities")
    .insert({
      interest_id: input.interestId ?? null,
      created_by_account_id: providerUser.id,
      title: input.title,
      organizer_name: input.organizerName,
      description: input.description,
      mode: input.mode,
      city_region: input.cityRegion,
      age_min: input.ageMin ?? null,
      age_max: input.ageMax ?? null,
      grade_bands: input.gradeBands,
      cost_type: input.costType,
      cost_summary: input.costSummary,
      eligibility_summary: input.eligibilitySummary,
      application_url: input.applicationUrl || null,
      source_url: input.sourceUrl,
      source_label: input.sourceLabel,
      is_government_programme: input.isGovernmentProgramme,
      is_sample_demo: false,
      deadline_at: input.deadlineAt ?? null,
      verification_status: "submitted",
    })
    .select!("id, verification_status")
    .single<{ id: string; verification_status: VerificationStatus }>();

  if (res.error || !res.data) {
    throw new AppError({
      code: "DEPENDENCY_UNAVAILABLE",
      message: "Could not submit opportunity for review.",
    });
  }

  logger.info("opportunities.submitted", {
    accountId: providerUser.id,
    opportunityId: res.data.id,
    verificationStatus: res.data.verification_status,
  });

  return {
    id: res.data.id,
    verificationStatus: res.data.verification_status,
  };
}

export async function reviewOpportunity(
  adminUser: SessionUser,
  opportunityId: string,
  input: VerifyOpportunityInput,
  deps?: { supabase?: OpportunitySupabaseLike }
): Promise<{ id: string; verificationStatus: VerificationStatus; notificationsCreated: number }> {
  assertAllowedRole(adminUser, ["admin"]);
  const supabase = getAdminWriteClient(deps?.supabase);

  const existingQuery = supabase
    .from("opportunities")
    .select("id, title, interest_id, verification_status")
    .eq("id", opportunityId);

  const existingRes = existingQuery.maybeSingle
    ? await existingQuery.maybeSingle<{
        id: string;
        title: string;
        interest_id: string | null;
        verification_status: VerificationStatus;
      }>()
    : { data: null, error: null };

  if (existingRes.error || !existingRes.data) {
    throw new AppError({ code: "NOT_FOUND", message: "Opportunity not found." });
  }

  const nowIso = new Date().toISOString();
  const updateRes = await supabase
    .from("opportunities")
    .update({
      verification_status: input.decision,
      last_checked_at: nowIso,
      next_review_at: input.nextReviewAt ?? null,
      reviewer_note: input.evidenceNote,
    })
    .eq("id", opportunityId)
    .select("id, verification_status")
    .single<{ id: string; verification_status: VerificationStatus }>();

  if (updateRes.error || !updateRes.data) {
    throw new AppError({
      code: "DEPENDENCY_UNAVAILABLE",
      message: "Could not update verification status.",
    });
  }

  await supabase.from("opportunity_verifications").insert({
    opportunity_id: opportunityId,
    reviewer_account_id: adminUser.id,
    previous_status: existingRes.data.verification_status,
    new_status: input.decision,
    evidence_note: input.evidenceNote,
  });

  await supabase.from("admin_audit_logs").insert({
    actor_account_id: adminUser.id,
    action: "opportunity.review",
    target_type: "opportunity",
    target_id: opportunityId,
    metadata: {
      previousStatus: existingRes.data.verification_status,
      newStatus: input.decision,
    },
  });

  let notificationsCreated = 0;
  if (input.decision === "verified" && existingRes.data.interest_id) {
    const followersRes = await supabase
      .from("followed_interests")
      .select("student_account_id, alerts_enabled")
      .eq("interest_id", existingRes.data.interest_id);

    const eligibleFollowers = ((followersRes.data ?? []) as Array<{
      student_account_id: string;
      alerts_enabled: boolean;
    }>).filter((f) => f.alerts_enabled);

    for (const follower of eligibleFollowers) {
      const existingNotesRes = await supabase
        .from("notifications")
        .select("id, action_href")
        .eq("recipient_account_id", follower.student_account_id);

      const actionHref = `/opportunities/${opportunityId}`;
      const alreadyNotified = (
        (existingNotesRes.data ?? []) as Array<{ action_href: string | null }>
      ).some((n) => n.action_href === actionHref);

      if (alreadyNotified) continue;

      const noteInsert = await supabase.from("notifications").insert({
        recipient_account_id: follower.student_account_id,
        type: "opportunity_match",
        title: `Verified listing added: ${existingRes.data.title}`,
        message:
          "A newly verified opportunity matches one of your followed interests. Review its eligibility and source details.",
        action_href: actionHref,
      });

      if (!noteInsert.error) {
        notificationsCreated += 1;
      }
    }
  }

  logger.info("admin.opportunity_reviewed", {
    adminId: adminUser.id,
    opportunityId,
    decision: input.decision,
    notificationsCreated,
  });

  return {
    id: updateRes.data.id,
    verificationStatus: updateRes.data.verification_status,
    notificationsCreated,
  };
}
