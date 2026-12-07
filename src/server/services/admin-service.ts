import type { EscalateReportInput } from "@/features/admin/schemas";
import { assertAllowedRole } from "@/lib/auth/permissions";
import { isSupabaseConfigured } from "@/lib/config/env";
import { AppError } from "@/lib/errors/app-error";
import { logger } from "@/lib/logging/logger";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { getAiKillSwitchState, type AiGatewaySupabaseLike } from "@/server/ai/ai-gateway";
import type {
  MentorModerationStatus,
  MentorVerificationStatus,
  SessionUser,
  VerificationStatus,
} from "@/types/domain";

export type AdminSupabaseLike = {
  from: (table: string) => {
    select: (columns: string) => {
      order?: (
        col: string,
        opts: { ascending: boolean }
      ) => {
        limit?: (n: number) => PromiseLike<{
          data: unknown[] | null;
          error: { message: string } | null;
        }>;
      } & PromiseLike<{
        data: unknown[] | null;
        error: { message: string } | null;
      }>;
      eq?: (col: string, val: unknown) => {
        maybeSingle?: <T>() => Promise<{
          data: T | null;
          error: { message: string } | null;
        }>;
      } & PromiseLike<{
        data: unknown[] | null;
        error: { message: string } | null;
      }>;
    } & PromiseLike<{
      data: unknown[] | null;
      error: { message: string } | null;
    }>;
    insert: (
      values: Record<string, unknown>
    ) => PromiseLike<{ error: { message: string } | null }>;
    update: (values: Record<string, unknown>) => {
      eq: (col: string, val: unknown) => {
        select: (columns: string) => {
          single: <T>() => Promise<{
            data: T | null;
            error: { message: string } | null;
          }>;
        };
      };
    };
  };
};

export type AdminOverviewData = {
  configured: boolean;
  counts: {
    totalAccounts: number;
    deletionRequests: number;
    pendingOpportunities: number;
    pendingMentors: number;
    openReports: number;
    urgentReports: number;
  };
  analytics: {
    followedInterestsTotal: number;
    completedActivitiesTotal: number;
    savedOpportunitiesTotal: number;
    aiInteractionsTotal: number;
    aiBlockedOrRedirectedTotal: number;
  };
  aiKillSwitch: {
    envEnabled: boolean;
    dbEnabled: boolean;
    effectiveEnabled: boolean;
    reason: string;
  };
  opportunityQueue: Array<{
    id: string;
    title: string;
    organizerName: string;
    sourceUrl: string;
    verificationStatus: VerificationStatus;
    deadlineAt: string | null;
    isSampleDemo: boolean;
  }>;
  mentorQueue: Array<{
    id: string;
    displayName: string;
    headline: string;
    verificationStatus: MentorVerificationStatus;
    moderationStatus: MentorModerationStatus;
  }>;
  reportQueue: Array<{
    id: string;
    targetType: string;
    targetId: string;
    reasonCategory: string;
    details: string;
    status: string;
    priority: string;
    assignedOwner: string | null;
    createdAt: string;
  }>;
  recentAuditLogs: Array<{
    id: string;
    actorAccountId: string | null;
    action: string;
    targetType: string;
    createdAt: string;
  }>;
};

function resolveAdmin(provided?: AdminSupabaseLike): AdminSupabaseLike | null {
  if (provided) return provided;
  if (!isSupabaseConfigured()) return null;
  return createSupabaseAdminClient() as unknown as AdminSupabaseLike;
}

export async function getAdminOverviewData(
  adminUser: SessionUser,
  deps?: { supabase?: AdminSupabaseLike }
): Promise<AdminOverviewData> {
  assertAllowedRole(adminUser, ["admin"]);
  const supabase = resolveAdmin(deps?.supabase);

  const aiKillSwitch = await getAiKillSwitchState({
    supabase: supabase as unknown as AiGatewaySupabaseLike | undefined,
  });

  if (!supabase) {
    return {
      configured: false,
      counts: {
        totalAccounts: 0,
        deletionRequests: 0,
        pendingOpportunities: 0,
        pendingMentors: 0,
        openReports: 0,
        urgentReports: 0,
      },
      analytics: {
        followedInterestsTotal: 0,
        completedActivitiesTotal: 0,
        savedOpportunitiesTotal: 0,
        aiInteractionsTotal: 0,
        aiBlockedOrRedirectedTotal: 0,
      },
      aiKillSwitch,
      opportunityQueue: [],
      mentorQueue: [],
      reportQueue: [],
      recentAuditLogs: [],
    };
  }

  const [
    accountsRes,
    oppsRes,
    mentorsRes,
    reportsRes,
    auditsRes,
    followedRes,
    progressRes,
    savedRes,
    aiLogsRes,
  ] = await Promise.all([
    supabase.from("accounts").select("id, status"),
    supabase
      .from("opportunities")
      .select(
        "id, title, organizer_name, source_url, verification_status, deadline_at, is_sample_demo"
      ),
    supabase
      .from("mentor_profiles")
      .select("id, display_name, headline, verification_status, moderation_status"),
    supabase
      .from("user_reports")
      .select(
        "id, target_type, target_id, reason_category, details, status, priority, assigned_owner, created_at"
      ),
    supabase
      .from("admin_audit_logs")
      .select("id, actor_account_id, action, target_type, created_at"),
    supabase.from("followed_interests").select("id"),
    supabase.from("activity_progress").select("id, status"),
    supabase.from("saved_opportunities").select("id"),
    supabase.from("ai_interaction_logs").select("id, safety_outcome"),
  ]);

  const accounts = (accountsRes.data ?? []) as Array<{ id: string; status: string }>;
  const opps = (oppsRes.data ?? []) as Array<{
    id: string;
    title: string;
    organizer_name: string;
    source_url: string;
    verification_status: VerificationStatus;
    deadline_at: string | null;
    is_sample_demo: boolean;
  }>;
  const mentors = (mentorsRes.data ?? []) as Array<{
    id: string;
    display_name: string;
    headline: string;
    verification_status: MentorVerificationStatus;
    moderation_status: MentorModerationStatus;
  }>;
  const reports = (reportsRes.data ?? []) as Array<{
    id: string;
    target_type: string;
    target_id: string;
    reason_category: string;
    details: string;
    status: string;
    priority: string;
    assigned_owner: string | null;
    created_at: string;
  }>;
  const audits = (auditsRes.data ?? []) as Array<{
    id: string;
    actor_account_id: string | null;
    action: string;
    target_type: string;
    created_at: string;
  }>;

  const pendingOppStatuses = new Set<VerificationStatus>([
    "submitted",
    "under_review",
    "needs_update",
  ]);
  const pendingMentorStatuses = new Set<MentorVerificationStatus>([
    "pending_review",
    "needs_info",
  ]);

  const completedActivitiesTotal = (
    (progressRes.data ?? []) as Array<{ status: string }>
  ).filter((p) => p.status === "completed").length;

  const aiLogs = (aiLogsRes.data ?? []) as Array<{ safety_outcome: string }>;
  const aiBlockedOrRedirectedTotal = aiLogs.filter(
    (l) =>
      l.safety_outcome === "blocked_input" ||
      l.safety_outcome === "blocked_output" ||
      l.safety_outcome === "crisis_redirect"
  ).length;

  return {
    configured: true,
    counts: {
      totalAccounts: accounts.length,
      deletionRequests: accounts.filter((a) => a.status === "deletion_requested").length,
      pendingOpportunities: opps.filter((o) =>
        pendingOppStatuses.has(o.verification_status)
      ).length,
      pendingMentors: mentors.filter((m) =>
        pendingMentorStatuses.has(m.verification_status)
      ).length,
      openReports: reports.filter(
        (r) => r.status === "open" || r.status === "under_review"
      ).length,
      urgentReports: reports.filter(
        (r) =>
          (r.status === "open" || r.status === "under_review") &&
          r.priority === "safeguarding_urgent"
      ).length,
    },
    analytics: {
      followedInterestsTotal: (followedRes.data ?? []).length,
      completedActivitiesTotal,
      savedOpportunitiesTotal: (savedRes.data ?? []).length,
      aiInteractionsTotal: aiLogs.length,
      aiBlockedOrRedirectedTotal,
    },
    aiKillSwitch,
    opportunityQueue: opps.slice(0, 20).map((o) => ({
      id: o.id,
      title: o.title,
      organizerName: o.organizer_name,
      sourceUrl: o.source_url,
      verificationStatus: o.verification_status,
      deadlineAt: o.deadline_at,
      isSampleDemo: o.is_sample_demo,
    })),
    mentorQueue: mentors.slice(0, 20).map((m) => ({
      id: m.id,
      displayName: m.display_name,
      headline: m.headline,
      verificationStatus: m.verification_status,
      moderationStatus: m.moderation_status,
    })),
    reportQueue: reports
      .filter((r) => r.status === "open" || r.status === "under_review")
      .slice(0, 20)
      .map((r) => ({
        id: r.id,
        targetType: r.target_type,
        targetId: r.target_id,
        reasonCategory: r.reason_category,
        details: r.details,
        status: r.status,
        priority: r.priority,
        assignedOwner: r.assigned_owner,
        createdAt: r.created_at,
      })),
    recentAuditLogs: audits.slice(0, 20).map((a) => ({
      id: a.id,
      actorAccountId: a.actor_account_id,
      action: a.action,
      targetType: a.target_type,
      createdAt: a.created_at,
    })),
  };
}

export async function expireStaleOpportunities(
  adminUser: SessionUser,
  deps?: { supabase?: AdminSupabaseLike; nowMs?: number }
): Promise<{ expiredCount: number }> {
  assertAllowedRole(adminUser, ["admin"]);
  const supabase = resolveAdmin(deps?.supabase);
  if (!supabase) {
    throw new AppError({
      code: "CONFIGURATION_ERROR",
      message: "Database service is not configured yet.",
    });
  }

  const oppsRes = await supabase
    .from("opportunities")
    .select("id, verification_status, deadline_at");

  if (oppsRes.error) {
    throw new AppError({
      code: "DEPENDENCY_UNAVAILABLE",
      message: "Unable to scan opportunities for expiry.",
    });
  }

  const nowMs = deps?.nowMs ?? Date.now();
  const stale = ((oppsRes.data ?? []) as Array<{
    id: string;
    verification_status: VerificationStatus;
    deadline_at: string | null;
  }>).filter((row) => {
    if (row.verification_status !== "verified") return false;
    if (!row.deadline_at) return false;
    const ms = Date.parse(row.deadline_at);
    return !Number.isNaN(ms) && ms < nowMs;
  });

  for (const item of stale) {
    await supabase
      .from("opportunities")
      .update({ verification_status: "expired" })
      .eq("id", item.id)
      .select("id")
      .single<{ id: string }>();

    await supabase.from("opportunity_verifications").insert({
      opportunity_id: item.id,
      reviewer_account_id: adminUser.id,
      previous_status: "verified",
      new_status: "expired",
      evidence_note: "Automated stale-deadline expiry sweep.",
    });
  }

  await supabase.from("admin_audit_logs").insert({
    actor_account_id: adminUser.id,
    action: "opportunity.expire_stale_sweep",
    target_type: "opportunity",
    metadata: { expiredCount: stale.length },
  });

  logger.info("admin.expire_stale_sweep", {
    adminId: adminUser.id,
    expiredCount: stale.length,
  });

  return { expiredCount: stale.length };
}

export async function escalateReportAsAdmin(
  adminUser: SessionUser,
  reportId: string,
  input: EscalateReportInput,
  deps?: { supabase?: AdminSupabaseLike }
): Promise<{ id: string; priority: string; assignedOwner: string }> {
  assertAllowedRole(adminUser, ["admin"]);
  const supabase = resolveAdmin(deps?.supabase);
  if (!supabase) {
    throw new AppError({
      code: "CONFIGURATION_ERROR",
      message: "Database service is not configured yet.",
    });
  }

  const updateRes = await supabase
    .from("user_reports")
    .update({
      priority: "safeguarding_urgent",
      status: "under_review",
      assigned_owner: input.assignedOwner,
      escalated_at: new Date().toISOString(),
      resolution_note: input.escalationNote,
    })
    .eq("id", reportId)
    .select("id, priority, assigned_owner")
    .single<{ id: string; priority: string; assigned_owner: string }>();

  if (updateRes.error || !updateRes.data) {
    throw new AppError({ code: "NOT_FOUND", message: "Report not found." });
  }

  await supabase.from("admin_audit_logs").insert({
    actor_account_id: adminUser.id,
    action: "report.safeguarding_escalate",
    target_type: "user_report",
    target_id: reportId,
    metadata: {
      assignedOwner: input.assignedOwner,
      priority: "safeguarding_urgent",
    },
  });

  return {
    id: updateRes.data.id,
    priority: updateRes.data.priority,
    assignedOwner: updateRes.data.assigned_owner,
  };
}
