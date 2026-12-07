import type {
  CreateAdminInterestInput,
  ExploreFilterInput,
  FollowInterestInput,
  UpdateFollowedInterestInput,
} from "@/features/explore/schemas";
import { assertAllowedRole } from "@/lib/auth/permissions";
import { isSupabaseConfigured } from "@/lib/config/env";
import { AppError } from "@/lib/errors/app-error";
import { logger } from "@/lib/logging/logger";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type {
  ExplorationGoal,
  FollowedInterestItem,
  InterestCategoryRecord,
  InterestDetail,
  InterestSummary,
  PathwayMode,
  RelatedInterestItem,
  SessionUser,
} from "@/types/domain";

export type ExploreQueryResult<T = unknown> = Promise<{
  data: T | null;
  error: { message: string } | null;
}>;

export interface ExploreFilterChain extends PromiseLike<{
  data: unknown[] | null;
  error: { message: string } | null;
}> {
  eq?: (col: string, val: unknown) => {
    maybeSingle: <T>() => ExploreQueryResult<T>;
  };
  order?: (
    col: string,
    opts: { ascending: boolean }
  ) => ExploreQueryResult<unknown[]>;
  maybeSingle?: <T>() => ExploreQueryResult<T>;
}

export type ExploreSupabaseLike = {
  from: (table: string) => {
    select: (columns: string) => {
      eq: (col: string, val: unknown) => ExploreFilterChain;
    };
    upsert: (
      values: Record<string, unknown>,
      opts?: { onConflict?: string }
    ) => {
      select: (columns: string) => {
        single: <T>() => ExploreQueryResult<T>;
      };
    };
    insert: (values: Record<string, unknown>) => {
      select: (columns: string) => {
        single: <T>() => ExploreQueryResult<T>;
      };
    };
    update: (values: Record<string, unknown>) => {
      eq: (col: string, val: unknown) => {
        eq: (col: string, val: unknown) => {
          select: (columns: string) => {
            maybeSingle: <T>() => ExploreQueryResult<T>;
          };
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

type CategoryRow = {
  id: string;
  slug: string;
  name: string;
  description: string;
  sort_order: number;
};

type InterestRow = {
  id: string;
  category_id: string;
  slug: string;
  name: string;
  short_summary: string;
  pathway_modes: PathwayMode[];
  editor_name: string;
  source_reference: string;
  reviewed_at: string;
};

type FieldContentRow = {
  overview: string;
  what_practitioners_do: string[];
  skills_to_develop: string[];
  challenges_and_realities: string[];
  recreational_path: string;
  learning_path: string;
  professional_path: string;
  editor_name: string;
  source_reference: string;
  reviewed_at: string;
};

type FollowedRow = {
  id: string;
  interest_id: string;
  exploration_goal: ExplorationGoal;
  alerts_enabled: boolean;
  updated_at: string;
};

type RelationshipRow = {
  related_interest_id: string;
  relationship_reason: string;
};

async function getReadableClient(provided?: ExploreSupabaseLike): Promise<ExploreSupabaseLike | null> {
  if (provided) return provided;
  if (!isSupabaseConfigured()) return null;
  return (await createSupabaseServerClient()) as unknown as ExploreSupabaseLike;
}

function getWriteClient(provided?: ExploreSupabaseLike): ExploreSupabaseLike {
  if (provided) return provided;
  if (!isSupabaseConfigured()) {
    throw new AppError({
      code: "CONFIGURATION_ERROR",
      message: "Database service is not configured yet.",
    });
  }
  return createSupabaseAdminClient() as unknown as ExploreSupabaseLike;
}

export async function listExploreCatalog(
  filters: ExploreFilterInput,
  sessionUser: SessionUser | null,
  deps?: { supabase?: ExploreSupabaseLike }
): Promise<{
  configured: boolean;
  categories: InterestCategoryRecord[];
  interests: InterestSummary[];
}> {
  const supabase = await getReadableClient(deps?.supabase);
  if (!supabase) {
    return {
      configured: false,
      categories: [],
      interests: [],
    };
  }

  const catQuery = supabase
    .from("interest_categories")
    .select("id, slug, name, description, sort_order")
    .eq("status", "active");

  const catRes = catQuery.order
    ? await catQuery.order("sort_order", { ascending: true })
    : await catQuery;

  if (catRes.error) {
    throw new AppError({
      code: "DEPENDENCY_UNAVAILABLE",
      message: "Unable to load exploration categories right now.",
    });
  }

  const categories: InterestCategoryRecord[] = ((catRes.data ?? []) as CategoryRow[]).map(
    (c) => ({
      id: c.id,
      slug: c.slug,
      name: c.name,
      description: c.description,
      sortOrder: c.sort_order,
    })
  );

  const categoryById = new Map(categories.map((c) => [c.id, c]));

  const intQuery = supabase
    .from("interests")
    .select(
      "id, category_id, slug, name, short_summary, pathway_modes, editor_name, source_reference, reviewed_at"
    )
    .eq("status", "reviewed");

  const intRes = intQuery.order
    ? await intQuery.order("name", { ascending: true })
    : await intQuery;

  if (intRes.error) {
    throw new AppError({
      code: "DEPENDENCY_UNAVAILABLE",
      message: "Unable to load interests right now.",
    });
  }

  const followedIds = new Set<string>();
  if (sessionUser) {
    const followedRes = await supabase
      .from("followed_interests")
      .select("id, interest_id, exploration_goal, alerts_enabled, updated_at")
      .eq("student_account_id", sessionUser.id);

    if (!followedRes.error && Array.isArray(followedRes.data)) {
      for (const row of followedRes.data as FollowedRow[]) {
        followedIds.add(row.interest_id);
      }
    }
  }

  const searchLower = filters.q.toLowerCase();
  const mapped: InterestSummary[] = [];

  for (const row of (intRes.data ?? []) as InterestRow[]) {
    const category = categoryById.get(row.category_id);
    if (!category) continue;

    if (filters.category && category.slug !== filters.category) continue;
    if (filters.mode && !row.pathway_modes.includes(filters.mode)) continue;
    if (searchLower) {
      const haystack = `${row.name} ${row.short_summary} ${category.name}`.toLowerCase();
      if (!haystack.includes(searchLower)) continue;
    }

    mapped.push({
      id: row.id,
      categoryId: category.id,
      categorySlug: category.slug,
      categoryName: category.name,
      slug: row.slug,
      name: row.name,
      shortSummary: row.short_summary,
      pathwayModes: row.pathway_modes,
      editorName: row.editor_name,
      sourceReference: row.source_reference,
      reviewedAt: row.reviewed_at,
      isFollowed: followedIds.has(row.id),
    });
  }

  return {
    configured: true,
    categories,
    interests: mapped,
  };
}

export async function getInterestDetailBySlug(
  slug: string,
  sessionUser: SessionUser | null,
  deps?: { supabase?: ExploreSupabaseLike }
): Promise<{
  configured: boolean;
  detail: InterestDetail | null;
}> {
  const supabase = await getReadableClient(deps?.supabase);
  if (!supabase) {
    return { configured: false, detail: null };
  }

  const interestQuery = supabase
    .from("interests")
    .select(
      "id, category_id, slug, name, short_summary, pathway_modes, editor_name, source_reference, reviewed_at"
    )
    .eq("slug", slug);

  const interestRes = interestQuery.eq
    ? await interestQuery.eq("status", "reviewed").maybeSingle<InterestRow>()
    : await interestQuery.maybeSingle!<InterestRow>();

  if (interestRes.error || !interestRes.data) {
    return { configured: true, detail: null };
  }

  const interest = interestRes.data;

  const catRes = await supabase
    .from("interest_categories")
    .select("id, slug, name, description, sort_order")
    .eq("id", interest.category_id)
    .maybeSingle!<CategoryRow>();

  const category = catRes.data;
  if (!category) {
    return { configured: true, detail: null };
  }

  const contentRes = await supabase
    .from("field_contents")
    .select(
      "overview, what_practitioners_do, skills_to_develop, challenges_and_realities, recreational_path, learning_path, professional_path, editor_name, source_reference, reviewed_at"
    )
    .eq("interest_id", interest.id)
    .maybeSingle!<FieldContentRow>();

  if (contentRes.error || !contentRes.data) {
    return { configured: true, detail: null };
  }

  const relRes = await supabase
    .from("interest_relationships")
    .select("related_interest_id, relationship_reason")
    .eq("interest_id", interest.id);

  const relatedInterests: RelatedInterestItem[] = [];
  if (!relRes.error && Array.isArray(relRes.data) && relRes.data.length > 0) {
    const allReviewedRes = await supabase
      .from("interests")
      .select("id, slug, name, short_summary")
      .eq("status", "reviewed");

    if (!allReviewedRes.error && Array.isArray(allReviewedRes.data)) {
      const byId = new Map(
        (allReviewedRes.data as Array<{ id: string; slug: string; name: string; short_summary: string }>).map(
          (item) => [item.id, item]
        )
      );
      for (const rel of relRes.data as RelationshipRow[]) {
        const target = byId.get(rel.related_interest_id);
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
    }
  }

  let followedRecord: FollowedInterestItem | null = null;
  if (sessionUser) {
    const followedQuery = supabase
      .from("followed_interests")
      .select("id, interest_id, exploration_goal, alerts_enabled, updated_at")
      .eq("student_account_id", sessionUser.id);

    const followedRes = followedQuery.eq
      ? await followedQuery.eq("interest_id", interest.id).maybeSingle<FollowedRow>()
      : await followedQuery.maybeSingle!<FollowedRow>();

    if (!followedRes.error && followedRes.data) {
      followedRecord = {
        id: followedRes.data.id,
        interestId: interest.id,
        slug: interest.slug,
        name: interest.name,
        categoryName: category.name,
        shortSummary: interest.short_summary,
        explorationGoal: followedRes.data.exploration_goal,
        alertsEnabled: followedRes.data.alerts_enabled,
        updatedAt: followedRes.data.updated_at,
      };
    }
  }

  const content = contentRes.data;

  return {
    configured: true,
    detail: {
      id: interest.id,
      categoryId: category.id,
      categorySlug: category.slug,
      categoryName: category.name,
      slug: interest.slug,
      name: interest.name,
      shortSummary: interest.short_summary,
      pathwayModes: interest.pathway_modes,
      editorName: content.editor_name || interest.editor_name,
      sourceReference: content.source_reference || interest.source_reference,
      reviewedAt: content.reviewed_at || interest.reviewed_at,
      isFollowed: Boolean(followedRecord),
      overview: content.overview,
      whatPractitionersDo: content.what_practitioners_do,
      skillsToDevelop: content.skills_to_develop,
      challengesAndRealities: content.challenges_and_realities,
      recreationalPath: content.recreational_path,
      learningPath: content.learning_path,
      professionalPath: content.professional_path,
      relatedInterests,
      followedRecord,
    },
  };
}

export async function listFollowedInterests(
  sessionUser: SessionUser,
  deps?: { supabase?: ExploreSupabaseLike }
): Promise<FollowedInterestItem[]> {
  const supabase = await getReadableClient(deps?.supabase);
  if (!supabase) return [];

  const followedQuery = supabase
    .from("followed_interests")
    .select("id, interest_id, exploration_goal, alerts_enabled, updated_at")
    .eq("student_account_id", sessionUser.id);

  const followedRes = followedQuery.order
    ? await followedQuery.order("updated_at", { ascending: false })
    : await followedQuery;

  if (followedRes.error) {
    throw new AppError({
      code: "DEPENDENCY_UNAVAILABLE",
      message: "Unable to load followed interests right now.",
    });
  }

  const rows = (followedRes.data ?? []) as FollowedRow[];
  if (rows.length === 0) return [];

  const [catRes, intRes] = await Promise.all([
    supabase
      .from("interest_categories")
      .select("id, slug, name, description, sort_order")
      .eq("status", "active"),
    supabase
      .from("interests")
      .select("id, category_id, slug, name, short_summary")
      .eq("status", "reviewed"),
  ]);

  if (catRes.error || intRes.error) {
    throw new AppError({
      code: "DEPENDENCY_UNAVAILABLE",
      message: "Unable to resolve followed interest metadata.",
    });
  }

  const catMap = new Map(
    ((catRes.data ?? []) as CategoryRow[]).map((c) => [c.id, c.name])
  );
  const intMap = new Map(
    ((intRes.data ?? []) as InterestRow[]).map((i) => [i.id, i])
  );

  const result: FollowedInterestItem[] = [];
  for (const row of rows) {
    const interest = intMap.get(row.interest_id);
    if (!interest) continue;

    result.push({
      id: row.id,
      interestId: interest.id,
      slug: interest.slug,
      name: interest.name,
      categoryName: catMap.get(interest.category_id) ?? "General",
      shortSummary: interest.short_summary,
      explorationGoal: row.exploration_goal,
      alertsEnabled: row.alerts_enabled,
      updatedAt: row.updated_at,
    });
  }

  return result;
}

export async function followStudentInterest(
  sessionUser: SessionUser,
  input: FollowInterestInput,
  deps?: { supabase?: ExploreSupabaseLike }
): Promise<FollowedRow> {
  if (sessionUser.account.status !== "active") {
    throw new AppError({ code: "FORBIDDEN", message: "Your account is not active." });
  }

  const supabase =
    deps?.supabase ??
    ((await createSupabaseServerClient()) as unknown as ExploreSupabaseLike);

  // Confirm the interest is reviewed before following
  const interestQuery = supabase
    .from("interests")
    .select("id")
    .eq("id", input.interestId);

  const interestCheck = interestQuery.eq
    ? await interestQuery.eq("status", "reviewed").maybeSingle<{ id: string }>()
    : await interestQuery.maybeSingle!<{ id: string }>();

  if (interestCheck.error || !interestCheck.data) {
    throw new AppError({
      code: "NOT_FOUND",
      message: "That interest is not available for following.",
    });
  }

  const upsertRes = await supabase
    .from("followed_interests")
    .upsert(
      {
        student_account_id: sessionUser.id,
        interest_id: input.interestId,
        exploration_goal: input.explorationGoal,
        alerts_enabled: input.alertsEnabled,
      },
      { onConflict: "student_account_id,interest_id" }
    )
    .select("id, interest_id, exploration_goal, alerts_enabled, updated_at")
    .single<FollowedRow>();

  if (upsertRes.error || !upsertRes.data) {
    throw new AppError({
      code: "DEPENDENCY_UNAVAILABLE",
      message: "Could not save this interest right now. Please try again.",
    });
  }

  logger.info("explore.interest_followed", {
    accountId: sessionUser.id,
    interestId: input.interestId,
    explorationGoal: input.explorationGoal,
  });

  return upsertRes.data;
}

export async function updateFollowedInterest(
  sessionUser: SessionUser,
  interestId: string,
  input: UpdateFollowedInterestInput,
  deps?: { supabase?: ExploreSupabaseLike }
): Promise<FollowedRow> {
  const supabase =
    deps?.supabase ??
    ((await createSupabaseServerClient()) as unknown as ExploreSupabaseLike);

  const res = await supabase
    .from("followed_interests")
    .update({
      exploration_goal: input.explorationGoal,
      alerts_enabled: input.alertsEnabled,
    })
    .eq("student_account_id", sessionUser.id)
    .eq("interest_id", interestId)
    .select("id, interest_id, exploration_goal, alerts_enabled, updated_at")
    .maybeSingle<FollowedRow>();

  if (res.error) {
    throw new AppError({
      code: "DEPENDENCY_UNAVAILABLE",
      message: "Could not update interest preferences right now.",
    });
  }

  if (!res.data) {
    throw new AppError({
      code: "NOT_FOUND",
      message: "Followed interest record not found.",
    });
  }

  return res.data;
}

export async function unfollowStudentInterest(
  sessionUser: SessionUser,
  interestId: string,
  deps?: { supabase?: ExploreSupabaseLike }
): Promise<void> {
  const supabase =
    deps?.supabase ??
    ((await createSupabaseServerClient()) as unknown as ExploreSupabaseLike);

  const res = await supabase
    .from("followed_interests")
    .delete()
    .eq("student_account_id", sessionUser.id)
    .eq("interest_id", interestId);

  if (res.error) {
    throw new AppError({
      code: "DEPENDENCY_UNAVAILABLE",
      message: "Could not remove this interest right now.",
    });
  }

  logger.info("explore.interest_unfollowed", {
    accountId: sessionUser.id,
    interestId,
  });
}

export async function createAdminInterest(
  adminUser: SessionUser,
  input: CreateAdminInterestInput,
  deps?: { supabase?: ExploreSupabaseLike }
): Promise<{ id: string; slug: string }> {
  assertAllowedRole(adminUser, ["admin"]);
  const supabase = getWriteClient(deps?.supabase);

  const catRes = await supabase
    .from("interest_categories")
    .select("id")
    .eq("slug", input.categorySlug)
    .maybeSingle!<{ id: string }>();

  if (catRes.error || !catRes.data) {
    throw new AppError({
      code: "NOT_FOUND",
      message: "Target category does not exist.",
    });
  }

  const nowIso = new Date().toISOString();
  const interestRes = await supabase
    .from("interests")
    .insert({
      category_id: catRes.data.id,
      slug: input.slug,
      name: input.name,
      short_summary: input.shortSummary,
      pathway_modes: input.pathwayModes,
      status: "reviewed",
      editor_name: input.editorName,
      source_reference: input.sourceReference,
      reviewed_at: nowIso,
    })
    .select("id, slug")
    .single<{ id: string; slug: string }>();

  if (interestRes.error || !interestRes.data) {
    throw new AppError({
      code: "CONFLICT",
      message: "Could not create interest. Check if the slug is already in use.",
    });
  }

  const contentRes = await supabase
    .from("field_contents")
    .insert({
      interest_id: interestRes.data.id,
      overview: input.overview,
      what_practitioners_do: input.whatPractitionersDo,
      skills_to_develop: input.skillsToDevelop,
      challenges_and_realities: input.challengesAndRealities,
      recreational_path: input.recreationalPath,
      learning_path: input.learningPath,
      professional_path: input.professionalPath,
      editor_name: input.editorName,
      source_reference: input.sourceReference,
      reviewed_at: nowIso,
    })
    .select("id")
    .single<{ id: string }>();

  if (contentRes.error) {
    throw new AppError({
      code: "DEPENDENCY_UNAVAILABLE",
      message: "Interest created, but field content failed to save.",
    });
  }

  logger.info("admin.interest_created", {
    adminId: adminUser.id,
    interestId: interestRes.data.id,
    slug: interestRes.data.slug,
  });

  return interestRes.data;
}
