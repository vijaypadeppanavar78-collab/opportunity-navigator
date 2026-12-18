import type {
  SaveReflectionInput,
  UpdateActivityProgressInput,
  UpdateGradeBandInput,
} from "@/features/pathways/schemas";
import { isSupabaseConfigured } from "@/lib/config/env";
import { AppError } from "@/lib/errors/app-error";
import { logger } from "@/lib/logging/logger";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type {
  ActivityStatus,
  GradeBand,
  PathwayDetail,
  PathwaySummary,
  ReflectionVisibility,
  RelatedInterestItem,
  RoadmapRevisionItem,
  RoadmapStepItem,
  SessionUser,
} from "@/types/domain";

export type PathwayQueryResult<T = unknown> = Promise<{
  data: T | null;
  error: { message: string } | null;
}>;

export interface PathwayFilterChain extends PromiseLike<{
  data: unknown[] | null;
  error: { message: string } | null;
}> {
  eq?: (col: string, val: unknown) => PathwayFilterChain;
  order?: (
    col: string,
    opts: { ascending: boolean }
  ) => PathwayQueryResult<unknown[]>;
  maybeSingle?: <T>() => PathwayQueryResult<T>;
}

export type PathwaySupabaseLike = {
  from: (table: string) => {
    select: (columns: string) => {
      eq: (col: string, val: unknown) => PathwayFilterChain;
    };
    upsert: (
      values: Record<string, unknown>,
      opts?: { onConflict?: string }
    ) => {
      select: (columns: string) => {
        single: <T>() => PathwayQueryResult<T>;
      };
    };
  };
};

type RoadmapRow = {
  id: string;
  interest_id: string;
  grade_band: GradeBand;
  stage: "beginner" | "intermediate";
  version: number;
  title: string;
  what_this_path_involves: string;
  practice_routine: string;
  equipment_and_cost: string;
  safety_note: string;
  guardian_discussion_prompts: string[];
  editor_name: string;
  source_reference: string;
  reviewed_at: string;
};

type StepRow = {
  id: string;
  roadmap_id: string;
  step_order: number;
  title: string;
  learning_goal: string;
  activity_description: string;
  milestone_label: string;
  estimated_time: string;
};

type RevisionRow = {
  id: string;
  roadmap_id: string;
  version: number;
  change_summary: string;
  editor_name: string;
  reviewed_at: string;
};

type ProgressRow = {
  roadmap_step_id: string;
  status: ActivityStatus;
};

type ReflectionRow = {
  roadmap_step_id: string;
  note: string;
  visibility: ReflectionVisibility;
};

type InterestRow = {
  id: string;
  category_id: string;
  slug: string;
  name: string;
  short_summary: string;
};

type CategoryRow = {
  id: string;
  name: string;
};

function mapGradeBandValue(value: string | null | undefined): GradeBand | null {
  if (
    value === "early_primary" ||
    value === "middle_school" ||
    value === "high_school"
  ) {
    return value;
  }
  return null;
}

async function resolveReadableClient(
  provided?: PathwaySupabaseLike
): Promise<PathwaySupabaseLike | null> {
  if (provided) return provided;
  if (!isSupabaseConfigured()) return null;
  return (await createSupabaseServerClient()) as unknown as PathwaySupabaseLike;
}

export async function getStudentGradeBand(
  sessionUser: SessionUser,
  deps?: { supabase?: PathwaySupabaseLike }
): Promise<GradeBand | null> {
  const supabase = await resolveReadableClient(deps?.supabase);
  if (!supabase) return null;

  const query = supabase
    .from("student_profiles")
    .select("grade_band")
    .eq("account_id", sessionUser.id);

  if (!query.maybeSingle) return null;
  const res = await query.maybeSingle<{ grade_band: string | null }>();
  if (res.error || !res.data) return null;
  return mapGradeBandValue(res.data.grade_band);
}

export async function updateStudentGradeBand(
  sessionUser: SessionUser,
  input: UpdateGradeBandInput,
  deps?: { supabase?: PathwaySupabaseLike }
): Promise<GradeBand> {
  if (sessionUser.account.status !== "active") {
    throw new AppError({ code: "FORBIDDEN", message: "Your account is not active." });
  }

  const supabase =
    deps?.supabase ??
    ((await createSupabaseServerClient()) as unknown as PathwaySupabaseLike);

  const res = await supabase
    .from("student_profiles")
    .upsert(
      {
        account_id: sessionUser.id,
        grade_band: input.gradeBand,
      },
      { onConflict: "account_id" }
    )
    .select("grade_band")
    .single<{ grade_band: GradeBand }>();

  if (res.error || !res.data) {
    throw new AppError({
      code: "DEPENDENCY_UNAVAILABLE",
      message: "Could not save your grade band right now.",
    });
  }

  logger.info("pathways.grade_band_updated", {
    accountId: sessionUser.id,
    gradeBand: input.gradeBand,
  });

  return res.data.grade_band;
}

export async function listPathwaysDirectory(
  sessionUser: SessionUser,
  filters: { gradeBand?: GradeBand; interestSlug?: string },
  deps?: { supabase?: PathwaySupabaseLike }
): Promise<{
  configured: boolean;
  savedGradeBand: GradeBand | null;
  activeGradeBand: GradeBand;
  pathways: PathwaySummary[];
}> {
  const supabase = await resolveReadableClient(deps?.supabase);
  if (!supabase) {
    return {
      configured: false,
      savedGradeBand: null,
      activeGradeBand: filters.gradeBand ?? "middle_school",
      pathways: [],
    };
  }

  const savedGradeBand = await getStudentGradeBand(sessionUser, { supabase });
  const activeGradeBand = filters.gradeBand ?? savedGradeBand ?? "middle_school";

  const roadmapChain = supabase
    .from("roadmaps")
    .select(
      "id, interest_id, grade_band, stage, version, title, what_this_path_involves, equipment_and_cost"
    )
    .eq("status", "reviewed");

  const roadmapsRes = roadmapChain.eq
    ? await roadmapChain.eq("grade_band", activeGradeBand)
    : await roadmapChain;

  if (roadmapsRes.error) {
    throw new AppError({
      code: "DEPENDENCY_UNAVAILABLE",
      message: "Unable to load pathways right now.",
    });
  }

  const roadmaps = (roadmapsRes.data ?? []) as RoadmapRow[];
  if (roadmaps.length === 0) {
    return {
      configured: true,
      savedGradeBand,
      activeGradeBand,
      pathways: [],
    };
  }

  const [intRes, catRes, stepsRes, progressRes] = await Promise.all([
    supabase
      .from("interests")
      .select("id, category_id, slug, name, short_summary")
      .eq("status", "reviewed"),
    supabase
      .from("interest_categories")
      .select("id, name")
      .eq("status", "active"),
    supabase
      .from("roadmap_steps")
      .select("id, roadmap_id, step_order")
      .eq("step_order", 1), // fallback handled below if needed; let's check full steps!
    supabase
      .from("activity_progress")
      .select("roadmap_step_id, status")
      .eq("student_account_id", sessionUser.id),
  ]);

  // Note: query all steps by looping or querying without step_order=1 filter if table allows.
  // Actually let's fetch steps per roadmap cleanly when building summaries if needed!
  void stepsRes;

  const intMap = new Map(
    ((intRes.data ?? []) as InterestRow[]).map((i) => [i.id, i])
  );
  const catMap = new Map(
    ((catRes.data ?? []) as CategoryRow[]).map((c) => [c.id, c.name])
  );

  const progressMap = new Map<string, ActivityStatus>();
  for (const row of (progressRes.data ?? []) as ProgressRow[]) {
    progressMap.set(row.roadmap_step_id, row.status);
  }

  const summaries: PathwaySummary[] = [];
  for (const rm of roadmaps) {
    const interest = intMap.get(rm.interest_id);
    if (!interest) continue;
    if (filters.interestSlug && interest.slug !== filters.interestSlug) continue;

    const rmStepsRes = await supabase
      .from("roadmap_steps")
      .select("id")
      .eq("roadmap_id", rm.id);
    const stepIds = ((rmStepsRes.data ?? []) as Array<{ id: string }>).map((s) => s.id);

    let completedSteps = 0;
    let inProgressSteps = 0;
    for (const stepId of stepIds) {
      const status = progressMap.get(stepId);
      if (status === "completed") completedSteps += 1;
      if (status === "in_progress") inProgressSteps += 1;
    }

    summaries.push({
      id: rm.id,
      interestId: interest.id,
      interestSlug: interest.slug,
      interestName: interest.name,
      categoryName: catMap.get(interest.category_id) ?? "General",
      gradeBand: rm.grade_band,
      stage: rm.stage,
      version: rm.version,
      title: rm.title,
      whatThisPathInvolves: rm.what_this_path_involves,
      equipmentAndCost: rm.equipment_and_cost,
      totalSteps: stepIds.length,
      completedSteps,
      inProgressSteps,
    });
  }

  summaries.sort((a, b) => a.interestName.localeCompare(b.interestName));

  return {
    configured: true,
    savedGradeBand,
    activeGradeBand,
    pathways: summaries,
  };
}

export async function getPathwayDetail(
  interestSlug: string,
  requestedGradeBand: GradeBand | undefined,
  sessionUser: SessionUser,
  deps?: { supabase?: PathwaySupabaseLike }
): Promise<{
  configured: boolean;
  savedGradeBand: GradeBand | null;
  activeGradeBand: GradeBand;
  interestFound: { slug: string; name: string } | null;
  detail: PathwayDetail | null;
}> {
  const supabase = await resolveReadableClient(deps?.supabase);
  if (!supabase) {
    return {
      configured: false,
      savedGradeBand: null,
      activeGradeBand: requestedGradeBand ?? "middle_school",
      interestFound: null,
      detail: null,
    };
  }

  const savedGradeBand = await getStudentGradeBand(sessionUser, { supabase });
  const activeGradeBand = requestedGradeBand ?? savedGradeBand ?? "middle_school";

  const intChain = supabase
    .from("interests")
    .select("id, category_id, slug, name, short_summary")
    .eq("slug", interestSlug);

  const intRes = intChain.eq
    ? await intChain.eq("status", "reviewed").maybeSingle!<InterestRow>()
    : await intChain.maybeSingle!<InterestRow>();

  if (intRes.error || !intRes.data) {
    return {
      configured: true,
      savedGradeBand,
      activeGradeBand,
      interestFound: null,
      detail: null,
    };
  }
  const interest = intRes.data;
  const interestFound = { slug: interest.slug, name: interest.name };

  const catRes = await supabase
    .from("interest_categories")
    .select("id, name")
    .eq("id", interest.category_id)
    .maybeSingle!<CategoryRow>();

  const roadmapsRes = await supabase
    .from("roadmaps")
    .select(
      "id, interest_id, grade_band, stage, version, title, what_this_path_involves, practice_routine, equipment_and_cost, safety_note, guardian_discussion_prompts, editor_name, source_reference, reviewed_at"
    )
    .eq("interest_id", interest.id);

  const allInterestRoadmaps = (roadmapsRes.data ?? []) as Array<
    RoadmapRow & { status?: string }
  >;
  const reviewedRoadmaps = allInterestRoadmaps.filter(
    (r) => !r.status || r.status === "reviewed"
  );

  const roadmap =
    reviewedRoadmaps.find((r) => r.grade_band === activeGradeBand) ??
    reviewedRoadmaps[0];

  if (!roadmap) {
    return {
      configured: true,
      savedGradeBand,
      activeGradeBand,
      interestFound,
      detail: null,
    };
  }

  const stepsQuery = supabase
    .from("roadmap_steps")
    .select(
      "id, roadmap_id, step_order, title, learning_goal, activity_description, milestone_label, estimated_time"
    )
    .eq("roadmap_id", roadmap.id);

  const stepsRes = stepsQuery.order
    ? await stepsQuery.order("step_order", { ascending: true })
    : await stepsQuery;

  const revisionsQuery = supabase
    .from("roadmap_revisions")
    .select("id, roadmap_id, version, change_summary, editor_name, reviewed_at")
    .eq("roadmap_id", roadmap.id);

  const revisionsRes = revisionsQuery.order
    ? await revisionsQuery.order("version", { ascending: false })
    : await revisionsQuery;

  const [progressRes, reflectionsRes, relRes, allReviewedIntsRes] = await Promise.all([
    supabase
      .from("activity_progress")
      .select("roadmap_step_id, status")
      .eq("student_account_id", sessionUser.id),
    supabase
      .from("reflections")
      .select("roadmap_step_id, note, visibility")
      .eq("student_account_id", sessionUser.id),
    supabase
      .from("interest_relationships")
      .select("related_interest_id, relationship_reason")
      .eq("interest_id", interest.id),
    supabase
      .from("interests")
      .select("id, slug, name, short_summary")
      .eq("status", "reviewed"),
  ]);

  const progressMap = new Map<string, ActivityStatus>();
  for (const row of (progressRes.data ?? []) as ProgressRow[]) {
    progressMap.set(row.roadmap_step_id, row.status);
  }

  const reflectionMap = new Map<
    string,
    { note: string; visibility: ReflectionVisibility }
  >();
  for (const row of (reflectionsRes.data ?? []) as ReflectionRow[]) {
    reflectionMap.set(row.roadmap_step_id, {
      note: row.note,
      visibility: row.visibility,
    });
  }

  const steps: RoadmapStepItem[] = ((stepsRes.data ?? []) as StepRow[])
    .sort((a, b) => a.step_order - b.step_order)
    .map((s) => {
      const refl = reflectionMap.get(s.id);
      return {
        id: s.id,
        stepOrder: s.step_order,
        title: s.title,
        learningGoal: s.learning_goal,
        activityDescription: s.activity_description,
        milestoneLabel: s.milestone_label,
        estimatedTime: s.estimated_time,
        progressStatus: progressMap.get(s.id) ?? "not_started",
        reflectionNote: refl?.note ?? "",
        reflectionVisibility: refl?.visibility ?? "private_to_student",
      };
    });

  const revisions: RoadmapRevisionItem[] = (
    (revisionsRes.data ?? []) as RevisionRow[]
  ).map((rev) => ({
    id: rev.id,
    version: rev.version,
    changeSummary: rev.change_summary,
    editorName: rev.editor_name,
    reviewedAt: rev.reviewed_at,
  }));

  const intById = new Map(
    ((allReviewedIntsRes.data ?? []) as InterestRow[]).map((i) => [i.id, i])
  );
  const relatedInterests: RelatedInterestItem[] = [];
  for (const rel of (relRes.data ?? []) as Array<{
    related_interest_id: string;
    relationship_reason: string;
  }>) {
    const target = intById.get(rel.related_interest_id);
    if (target) {
      relatedInterests.push({
        id: target.id,
        slug: target.slug,
        name: target.name,
        shortSummary: target.short_summary,
        relationshipReason: rel.relationship_reason,
      });
    }
  }

  const completedSteps = steps.filter((s) => s.progressStatus === "completed").length;
  const inProgressSteps = steps.filter(
    (s) => s.progressStatus === "in_progress"
  ).length;

  return {
    configured: true,
    savedGradeBand,
    activeGradeBand: roadmap.grade_band,
    interestFound,
    detail: {
      id: roadmap.id,
      interestId: interest.id,
      interestSlug: interest.slug,
      interestName: interest.name,
      categoryName: catRes.data?.name ?? "General",
      gradeBand: roadmap.grade_band,
      stage: roadmap.stage,
      version: roadmap.version,
      title: roadmap.title,
      whatThisPathInvolves: roadmap.what_this_path_involves,
      practiceRoutine: roadmap.practice_routine,
      equipmentAndCost: roadmap.equipment_and_cost,
      safetyNote: roadmap.safety_note,
      guardianDiscussionPrompts: roadmap.guardian_discussion_prompts ?? [],
      editorName: roadmap.editor_name,
      sourceReference: roadmap.source_reference,
      reviewedAt: roadmap.reviewed_at,
      totalSteps: steps.length,
      completedSteps,
      inProgressSteps,
      steps,
      revisions,
      relatedInterests,
    },
  };
}

async function assertStepIsReviewed(
  supabase: PathwaySupabaseLike,
  roadmapStepId: string
): Promise<void> {
  const stepQuery = supabase
    .from("roadmap_steps")
    .select("id, roadmap_id")
    .eq("id", roadmapStepId);

  const stepRes = stepQuery.maybeSingle
    ? await stepQuery.maybeSingle<{ id: string; roadmap_id: string }>()
    : { data: null, error: null };

  if (stepRes.error || !stepRes.data) {
    throw new AppError({
      code: "NOT_FOUND",
      message: "Roadmap activity step not found.",
    });
  }

  const rmQuery = supabase
    .from("roadmaps")
    .select("id")
    .eq("id", stepRes.data.roadmap_id);

  const rmRes = rmQuery.eq
    ? await rmQuery.eq("status", "reviewed").maybeSingle!<{ id: string }>()
    : await rmQuery.maybeSingle!<{ id: string }>();

  if (rmRes.error || !rmRes.data) {
    throw new AppError({
      code: "NOT_FOUND",
      message: "Roadmap is not available.",
    });
  }
}

export async function upsertActivityProgress(
  sessionUser: SessionUser,
  input: UpdateActivityProgressInput,
  deps?: { supabase?: PathwaySupabaseLike }
): Promise<{ roadmapStepId: string; status: ActivityStatus }> {
  if (sessionUser.account.status !== "active") {
    throw new AppError({ code: "FORBIDDEN", message: "Your account is not active." });
  }

  const supabase =
    deps?.supabase ??
    ((await createSupabaseServerClient()) as unknown as PathwaySupabaseLike);

  await assertStepIsReviewed(supabase, input.roadmapStepId);

  const nowIso = new Date().toISOString();
  const payload: Record<string, unknown> = {
    student_account_id: sessionUser.id,
    roadmap_step_id: input.roadmapStepId,
    status: input.status,
  };

  if (input.status === "in_progress") {
    payload.started_at = nowIso;
    payload.completed_at = null;
  } else if (input.status === "completed") {
    payload.started_at = nowIso;
    payload.completed_at = nowIso;
  } else {
    payload.completed_at = null;
  }

  const res = await supabase
    .from("activity_progress")
    .upsert(payload, { onConflict: "student_account_id,roadmap_step_id" })
    .select("roadmap_step_id, status")
    .single<{ roadmap_step_id: string; status: ActivityStatus }>();

  if (res.error || !res.data) {
    throw new AppError({
      code: "DEPENDENCY_UNAVAILABLE",
      message: "Could not save activity progress right now.",
    });
  }

  logger.info("pathways.activity_progress_saved", {
    accountId: sessionUser.id,
    roadmapStepId: input.roadmapStepId,
    status: input.status,
  });

  return {
    roadmapStepId: res.data.roadmap_step_id,
    status: res.data.status,
  };
}

export async function saveStepReflection(
  sessionUser: SessionUser,
  input: SaveReflectionInput,
  deps?: { supabase?: PathwaySupabaseLike }
): Promise<{
  roadmapStepId: string;
  note: string;
  visibility: ReflectionVisibility;
}> {
  if (sessionUser.account.status !== "active") {
    throw new AppError({ code: "FORBIDDEN", message: "Your account is not active." });
  }

  const supabase =
    deps?.supabase ??
    ((await createSupabaseServerClient()) as unknown as PathwaySupabaseLike);

  await assertStepIsReviewed(supabase, input.roadmapStepId);

  const res = await supabase
    .from("reflections")
    .upsert(
      {
        student_account_id: sessionUser.id,
        roadmap_step_id: input.roadmapStepId,
        note: input.note,
        visibility: input.visibility,
      },
      { onConflict: "student_account_id,roadmap_step_id" }
    )
    .select("roadmap_step_id, note, visibility")
    .single<{
      roadmap_step_id: string;
      note: string;
      visibility: ReflectionVisibility;
    }>();

  if (res.error || !res.data) {
    throw new AppError({
      code: "DEPENDENCY_UNAVAILABLE",
      message: "Could not save your reflection right now.",
    });
  }

  logger.info("pathways.reflection_saved", {
    accountId: sessionUser.id,
    roadmapStepId: input.roadmapStepId,
    visibility: input.visibility,
  });

  return {
    roadmapStepId: res.data.roadmap_step_id,
    note: res.data.note,
    visibility: res.data.visibility,
  };
}

export async function getStudentContinueLearning(
  sessionUser: SessionUser,
  deps?: { supabase?: PathwaySupabaseLike }
): Promise<{
  continueLearning: Array<{
    roadmapId: string;
    interestSlug: string;
    interestName: string;
    title: string;
    gradeBand: GradeBand;
    completedSteps: number;
    totalSteps: number;
  }>;
  completedActivitiesCount: number;
}> {
  const supabase = await resolveReadableClient(deps?.supabase);
  if (!supabase) {
    return { continueLearning: [], completedActivitiesCount: 0 };
  }

  const progressRes = await supabase
    .from("activity_progress")
    .select("roadmap_step_id, status")
    .eq("student_account_id", sessionUser.id);

  if (progressRes.error) {
    throw new AppError({
      code: "DEPENDENCY_UNAVAILABLE",
      message: "Unable to load activity progress.",
    });
  }

  const progressRows = ((progressRes.data ?? []) as ProgressRow[]).filter(
    (r) => r.status === "in_progress" || r.status === "completed"
  );

  const completedActivitiesCount = progressRows.filter(
    (r) => r.status === "completed"
  ).length;

  if (progressRows.length === 0) {
    return { continueLearning: [], completedActivitiesCount: 0 };
  }

  const activeStepIds = new Set(progressRows.map((r) => r.roadmap_step_id));
  const statusByStep = new Map(
    progressRows.map((r) => [r.roadmap_step_id, r.status])
  );

  const [roadmapsRes, interestsRes] = await Promise.all([
    supabase
      .from("roadmaps")
      .select("id, interest_id, title, grade_band")
      .eq("status", "reviewed"),
    supabase
      .from("interests")
      .select("id, slug, name")
      .eq("status", "reviewed"),
  ]);

  if (roadmapsRes.error || interestsRes.error) {
    throw new AppError({
      code: "DEPENDENCY_UNAVAILABLE",
      message: "Unable to resolve active roadmaps.",
    });
  }

  const intMap = new Map(
    ((interestsRes.data ?? []) as InterestRow[]).map((i) => [i.id, i])
  );

  const continueLearning: Array<{
    roadmapId: string;
    interestSlug: string;
    interestName: string;
    title: string;
    gradeBand: GradeBand;
    completedSteps: number;
    totalSteps: number;
  }> = [];

  for (const rm of (roadmapsRes.data ?? []) as RoadmapRow[]) {
    const stepsRes = await supabase
      .from("roadmap_steps")
      .select("id")
      .eq("roadmap_id", rm.id);

    const stepIds = ((stepsRes.data ?? []) as Array<{ id: string }>).map((s) => s.id);
    const hasActivity = stepIds.some((id) => activeStepIds.has(id));
    if (!hasActivity) continue;

    const interest = intMap.get(rm.interest_id);
    if (!interest) continue;

    const completedSteps = stepIds.filter(
      (id) => statusByStep.get(id) === "completed"
    ).length;

    continueLearning.push({
      roadmapId: rm.id,
      interestSlug: interest.slug,
      interestName: interest.name,
      title: rm.title,
      gradeBand: rm.grade_band,
      completedSteps,
      totalSteps: stepIds.length,
    });
  }

  return { continueLearning, completedActivitiesCount };
}
