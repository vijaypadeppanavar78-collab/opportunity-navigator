import { isSupabaseConfigured } from "@/lib/config/env";
import { AppError } from "@/lib/errors/app-error";
import { logger } from "@/lib/logging/logger";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { SessionUser } from "@/types/domain";

export type PrivacySupabaseLike = {
  from: (table: string) => {
    select: (columns: string) => {
      eq: (col: string, val: unknown) => PromiseLike<{
        data: unknown[] | null;
        error: { message: string } | null;
      }>;
    };
    insert: (
      values: Record<string, unknown>
    ) => PromiseLike<{ error: { message: string } | null }>;
  };
};

export type AccountDataExport = {
  exportedAt: string;
  account: {
    id: string;
    email: string;
    role: string;
    displayName: string;
    status: string;
  };
  studentProfile: unknown[];
  followedInterests: unknown[];
  activityProgress: unknown[];
  reflections: unknown[];
  savedOpportunities: unknown[];
  notifications: unknown[];
};

export async function exportOwnAccountData(
  sessionUser: SessionUser,
  deps?: { supabase?: PrivacySupabaseLike }
): Promise<AccountDataExport> {
  if (!deps?.supabase && !isSupabaseConfigured()) {
    throw new AppError({
      code: "CONFIGURATION_ERROR",
      message: "Database service is not configured yet.",
    });
  }

  const supabase =
    deps?.supabase ??
    ((await createSupabaseServerClient()) as unknown as PrivacySupabaseLike);

  const [
    profileRes,
    followedRes,
    progressRes,
    reflectionsRes,
    savedRes,
    notificationsRes,
  ] = await Promise.all([
    supabase
      .from("student_profiles")
      .select("age_band, grade_band, city_region, updated_at")
      .eq("account_id", sessionUser.id),
    supabase
      .from("followed_interests")
      .select("interest_id, exploration_goal, alerts_enabled, created_at")
      .eq("student_account_id", sessionUser.id),
    supabase
      .from("activity_progress")
      .select("roadmap_step_id, status, started_at, completed_at")
      .eq("student_account_id", sessionUser.id),
    supabase
      .from("reflections")
      .select("roadmap_step_id, note, visibility, updated_at")
      .eq("student_account_id", sessionUser.id),
    supabase
      .from("saved_opportunities")
      .select("opportunity_id, application_status, notes, updated_at")
      .eq("student_account_id", sessionUser.id),
    supabase
      .from("notifications")
      .select("type, title, message, read_at, created_at")
      .eq("recipient_account_id", sessionUser.id),
  ]);

  await supabase.from("data_export_requests").insert({
    account_id: sessionUser.id,
    status: "completed",
  });

  logger.info("privacy.account_data_exported", {
    accountId: sessionUser.id,
  });

  return {
    exportedAt: new Date().toISOString(),
    account: {
      id: sessionUser.id,
      email: sessionUser.email,
      role: sessionUser.account.role,
      displayName: sessionUser.account.displayName,
      status: sessionUser.account.status,
    },
    studentProfile: profileRes.data ?? [],
    followedInterests: followedRes.data ?? [],
    activityProgress: progressRes.data ?? [],
    reflections: reflectionsRes.data ?? [],
    savedOpportunities: savedRes.data ?? [],
    notifications: notificationsRes.data ?? [],
  };
}
