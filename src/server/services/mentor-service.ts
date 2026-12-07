import type {
  GuardianRequestDecisionInput,
  MentorApplicationInput,
  MentorRequestCreateInput,
  MentorResponseInput,
  ModerateReportInput,
  VerifyMentorInput,
} from "@/features/mentors/schemas";
import type { ReportOpportunityInput } from "@/features/opportunities/schemas";
import { assertAllowedRole } from "@/lib/auth/permissions";
import { isSupabaseConfigured } from "@/lib/config/env";
import { AppError } from "@/lib/errors/app-error";
import { logger } from "@/lib/logging/logger";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  getActiveGuardianAndConsentForStudent,
  type GuardianSupabaseLike,
} from "@/server/services/guardian-service";
import type {
  MentorModerationStatus,
  MentorPricingType,
  MentorPublicProfile,
  MentorRequestRecord,
  MentorRequestStatus,
  MentorVerificationStatus,
  OpportunityMode,
  SessionUser,
} from "@/types/domain";

export type MentorQueryResult<T = unknown> = Promise<{
  data: T | null;
  error: { message: string } | null;
}>;

export interface MentorFilterChain extends PromiseLike<{
  data: unknown[] | null;
  error: { message: string } | null;
}> {
  eq?: (col: string, val: unknown) => MentorFilterChain;
  in?: (col: string, vals: unknown[]) => MentorFilterChain;
  order?: (
    col: string,
    opts: { ascending: boolean }
  ) => MentorQueryResult<unknown[]>;
  maybeSingle?: <T>() => MentorQueryResult<T>;
}

export type MentorSupabaseLike = {
  from: (table: string) => {
    select: (columns: string) => {
      eq: (col: string, val: unknown) => MentorFilterChain;
    };
    insert: (values: Record<string, unknown>) => {
      select?: (columns: string) => {
        single: <T>() => MentorQueryResult<T>;
      };
    } & PromiseLike<{ error: { message: string } | null }>;
    upsert: (
      values: Record<string, unknown>,
      opts?: { onConflict?: string }
    ) => {
      select: (columns: string) => {
        single: <T>() => MentorQueryResult<T>;
      };
    };
    update: (values: Record<string, unknown>) => {
      eq: (col: string, val: unknown) => {
        select: (columns: string) => {
          single: <T>() => MentorQueryResult<T>;
        };
      };
    };
  };
};

type MentorRow = {
  id: string;
  account_id: string;
  display_name: string;
  headline: string;
  bio: string;
  skills: string[];
  experience_summary: string;
  service_format: OpportunityMode;
  city_region: string;
  pricing_type: MentorPricingType;
  pricing_summary: string;
  availability_summary: string;
  response_expectation: string;
  is_sponsored: boolean;
  verification_status: MentorVerificationStatus;
  verification_scope: string;
  verified_at: string | null;
  moderation_status: MentorModerationStatus;
};

type RequestRow = {
  id: string;
  student_account_id: string;
  guardian_account_id: string;
  mentor_profile_id: string;
  topic: string;
  student_message: string;
  guardian_note: string | null;
  mentor_response_note: string | null;
  status: MentorRequestStatus;
  created_at: string;
  updated_at: string;
};

function mapMentorRow(row: MentorRow): MentorPublicProfile {
  return {
    id: row.id,
    accountId: row.account_id,
    displayName: row.display_name,
    headline: row.headline,
    bio: row.bio,
    skills: row.skills ?? [],
    experienceSummary: row.experience_summary,
    serviceFormat: row.service_format,
    cityRegion: row.city_region,
    pricingType: row.pricing_type,
    pricingSummary: row.pricing_summary,
    availabilitySummary: row.availability_summary,
    responseExpectation: row.response_expectation,
    isSponsored: row.is_sponsored,
    verificationStatus: row.verification_status,
    verificationScope: row.verification_scope,
    verifiedAt: row.verified_at,
    moderationStatus: row.moderation_status,
  };
}

function mapRequestRow(row: RequestRow): MentorRequestRecord {
  return {
    id: row.id,
    studentAccountId: row.student_account_id,
    guardianAccountId: row.guardian_account_id,
    mentorProfileId: row.mentor_profile_id,
    topic: row.topic,
    studentMessage: row.student_message,
    guardianNote: row.guardian_note,
    mentorResponseNote: row.mentor_response_note,
    status: row.status,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

async function getReadableClient(
  provided?: MentorSupabaseLike
): Promise<MentorSupabaseLike | null> {
  if (provided) return provided;
  if (!isSupabaseConfigured()) return null;
  return (await createSupabaseServerClient()) as unknown as MentorSupabaseLike;
}

function getAdminClient(provided?: MentorSupabaseLike): MentorSupabaseLike {
  if (provided) return provided;
  if (!isSupabaseConfigured()) {
    throw new AppError({
      code: "CONFIGURATION_ERROR",
      message: "Database service is not configured yet.",
    });
  }
  return createSupabaseAdminClient() as unknown as MentorSupabaseLike;
}

export async function listVerifiedMentors(
  filters: { q?: string; format?: string; pricing?: string },
  sessionUser: SessionUser | null,
  deps?: { supabase?: MentorSupabaseLike }
): Promise<{ configured: boolean; mentors: MentorPublicProfile[] }> {
  const supabase = await getReadableClient(deps?.supabase);
  if (!supabase) return { configured: false, mentors: [] };

  const chain = supabase
    .from("mentor_profiles")
    .select(
      "id, account_id, display_name, headline, bio, skills, experience_summary, service_format, city_region, pricing_type, pricing_summary, availability_summary, response_expectation, is_sponsored, verification_status, verification_scope, verified_at, moderation_status"
    )
    .eq("verification_status", "verified");

  const mentorsRes = chain.eq ? await chain.eq("moderation_status", "active") : await chain;
  if (mentorsRes.error) {
    throw new AppError({
      code: "DEPENDENCY_UNAVAILABLE",
      message: "Unable to load mentors right now.",
    });
  }

  const blockedIds = new Set<string>();
  if (sessionUser) {
    const blocksRes = await supabase
      .from("user_blocks")
      .select("blocked_account_id")
      .eq("blocker_account_id", sessionUser.id);
    if (!blocksRes.error && Array.isArray(blocksRes.data)) {
      for (const b of blocksRes.data as Array<{ blocked_account_id: string }>) {
        blockedIds.add(b.blocked_account_id);
      }
    }
  }

  const qLower = (filters.q ?? "").trim().toLowerCase();
  const mentors: MentorPublicProfile[] = [];

  for (const row of (mentorsRes.data ?? []) as MentorRow[]) {
    if (
      row.verification_status !== "verified" ||
      row.moderation_status !== "active"
    ) {
      continue;
    }
    if (blockedIds.has(row.account_id)) continue;
    if (filters.format && row.service_format !== filters.format) continue;
    if (filters.pricing && row.pricing_type !== filters.pricing) continue;
    if (qLower) {
      const hay = `${row.display_name} ${row.headline} ${row.skills.join(" ")} ${row.city_region}`.toLowerCase();
      if (!hay.includes(qLower)) continue;
    }
    mentors.push(mapMentorRow(row));
  }

  return { configured: true, mentors };
}

export async function getVerifiedMentorDetail(
  mentorProfileId: string,
  sessionUser: SessionUser | null,
  deps?: { supabase?: MentorSupabaseLike }
): Promise<{ configured: boolean; mentor: MentorPublicProfile | null }> {
  const supabase = await getReadableClient(deps?.supabase);
  if (!supabase) return { configured: false, mentor: null };

  const chain = supabase
    .from("mentor_profiles")
    .select(
      "id, account_id, display_name, headline, bio, skills, experience_summary, service_format, city_region, pricing_type, pricing_summary, availability_summary, response_expectation, is_sponsored, verification_status, verification_scope, verified_at, moderation_status"
    )
    .eq("id", mentorProfileId);

  const res = chain.maybeSingle
    ? await chain.maybeSingle<MentorRow>()
    : { data: null, error: null };

  if (
    res.error ||
    !res.data ||
    res.data.verification_status !== "verified" ||
    res.data.moderation_status !== "active"
  ) {
    return { configured: true, mentor: null };
  }

  if (sessionUser) {
    const blockChain = supabase
      .from("user_blocks")
      .select("id")
      .eq("blocker_account_id", sessionUser.id);
    const blockRes = blockChain.eq
      ? await blockChain.eq("blocked_account_id", res.data.account_id).maybeSingle?.<{ id: string }>()
      : { data: null };
    if (blockRes?.data) {
      return { configured: true, mentor: null };
    }
  }

  return { configured: true, mentor: mapMentorRow(res.data) };
}

export async function getMyMentorProfile(
  mentorUser: SessionUser,
  deps?: { supabase?: MentorSupabaseLike }
): Promise<MentorPublicProfile | null> {
  assertAllowedRole(mentorUser, ["mentor", "provider", "admin"]);
  const supabase = await getReadableClient(deps?.supabase);
  if (!supabase) return null;

  const query = supabase
    .from("mentor_profiles")
    .select(
      "id, account_id, display_name, headline, bio, skills, experience_summary, service_format, city_region, pricing_type, pricing_summary, availability_summary, response_expectation, is_sponsored, verification_status, verification_scope, verified_at, moderation_status"
    )
    .eq("account_id", mentorUser.id);

  const res = query.maybeSingle
    ? await query.maybeSingle<MentorRow>()
    : { data: null, error: null };

  return res.data ? mapMentorRow(res.data) : null;
}

export async function submitMentorApplication(
  mentorUser: SessionUser,
  input: MentorApplicationInput,
  deps?: { supabase?: MentorSupabaseLike }
): Promise<MentorPublicProfile> {
  assertAllowedRole(mentorUser, ["mentor", "provider", "admin"]);
  const supabase =
    deps?.supabase ??
    ((await createSupabaseServerClient()) as unknown as MentorSupabaseLike);

  // Providers/mentors cannot self-award 'verified'; verification fields are pinned server-side.
  const upsertRes = await supabase
    .from("mentor_profiles")
    .upsert(
      {
        account_id: mentorUser.id,
        display_name: input.displayName,
        headline: input.headline,
        bio: input.bio,
        skills: input.skills,
        experience_summary: input.experienceSummary,
        service_format: input.serviceFormat,
        city_region: input.cityRegion,
        pricing_type: input.pricingType,
        pricing_summary: input.pricingSummary,
        availability_summary: input.availabilitySummary,
        response_expectation: input.responseExpectation,
        verification_status: "pending_review",
        verification_scope: "Pending staff verification",
        moderation_status: "active",
      },
      { onConflict: "account_id" }
    )
    .select(
      "id, account_id, display_name, headline, bio, skills, experience_summary, service_format, city_region, pricing_type, pricing_summary, availability_summary, response_expectation, is_sponsored, verification_status, verification_scope, verified_at, moderation_status"
    )
    .single<MentorRow>();

  if (upsertRes.error || !upsertRes.data) {
    throw new AppError({
      code: "DEPENDENCY_UNAVAILABLE",
      message: "Could not submit your mentor profile right now.",
    });
  }

  if (input.credentialTitle && input.credentialIssuer) {
    await supabase.from("mentor_credentials").insert({
      mentor_profile_id: upsertRes.data.id,
      credential_title: input.credentialTitle,
      issuer: input.credentialIssuer,
      review_status: "pending",
    });
  }

  logger.info("mentors.application_submitted", {
    accountId: mentorUser.id,
    mentorProfileId: upsertRes.data.id,
  });

  return mapMentorRow(upsertRes.data);
}

export async function createMentorRequest(
  studentUser: SessionUser,
  input: MentorRequestCreateInput,
  deps?: {
    supabase?: MentorSupabaseLike;
    guardianSupabase?: GuardianSupabaseLike;
  }
): Promise<MentorRequestRecord> {
  if (studentUser.account.status !== "active") {
    throw new AppError({ code: "FORBIDDEN", message: "Your account is not active." });
  }

  const supabase = getAdminClient(deps?.supabase);

  const mentorChain = supabase
    .from("mentor_profiles")
    .select("id, account_id, display_name, verification_status, moderation_status")
    .eq("id", input.mentorProfileId);

  const mentorRes = mentorChain.maybeSingle
    ? await mentorChain.maybeSingle<{
        id: string;
        account_id: string;
        display_name: string;
        verification_status: MentorVerificationStatus;
        moderation_status: MentorModerationStatus;
      }>()
    : { data: null, error: null };

  if (
    mentorRes.error ||
    !mentorRes.data ||
    mentorRes.data.verification_status !== "verified" ||
    mentorRes.data.moderation_status !== "active"
  ) {
    throw new AppError({
      code: "NOT_FOUND",
      message: "Verified mentor is not available for requests.",
    });
  }

  const blockChain = supabase
    .from("user_blocks")
    .select("id")
    .eq("blocker_account_id", studentUser.id);
  const blockRes = blockChain.eq
    ? await blockChain.eq("blocked_account_id", mentorRes.data.account_id).maybeSingle?.<{ id: string }>()
    : { data: null };
  if (blockRes?.data) {
    throw new AppError({
      code: "FORBIDDEN",
      message: "You have blocked this mentor.",
    });
  }

  // Child safety gate: require active linked guardian + granted consent
  const guardianLink = await getActiveGuardianAndConsentForStudent(studentUser.id, {
    supabase:
      deps?.guardianSupabase ?? (supabase as unknown as GuardianSupabaseLike),
  });

  if (!guardianLink || !guardianLink.consentGranted) {
    throw new AppError({
      code: "FORBIDDEN",
      message:
        "A linked parent or guardian with active consent must approve mentor contact before sending a request.",
    });
  }

  const insertRes = await supabase
    .from("mentor_requests")
    .insert({
      student_account_id: studentUser.id,
      guardian_account_id: guardianLink.guardianAccountId,
      mentor_profile_id: input.mentorProfileId,
      topic: input.topic,
      student_message: input.studentMessage,
      status: "pending_guardian_approval",
    })
    .select!(
      "id, student_account_id, guardian_account_id, mentor_profile_id, topic, student_message, guardian_note, mentor_response_note, status, created_at, updated_at"
    )
    .single<RequestRow>();

  if (insertRes.error || !insertRes.data) {
    throw new AppError({
      code: "DEPENDENCY_UNAVAILABLE",
      message: "Could not submit your guidance request right now.",
    });
  }

  await supabase.from("notifications").insert({
    recipient_account_id: guardianLink.guardianAccountId,
    type: "guardian_alert",
    title: `Mentor request awaiting your approval: ${mentorRes.data.display_name}`,
    message: `${studentUser.account.displayName} requested guidance on "${input.topic}". Review and approve or decline before any mentor contact occurs.`,
    action_href: "/parent/mentor-requests",
  });

  logger.info("mentors.request_created_pending_guardian", {
    studentId: studentUser.id,
    guardianId: guardianLink.guardianAccountId,
    mentorProfileId: input.mentorProfileId,
  });

  return mapRequestRow(insertRes.data);
}

export async function listGuardianMentorRequests(
  guardianUser: SessionUser,
  deps?: { supabase?: MentorSupabaseLike }
): Promise<MentorRequestRecord[]> {
  assertAllowedRole(guardianUser, ["guardian", "admin"]);
  const supabase = await getReadableClient(deps?.supabase);
  if (!supabase) return [];

  const query = supabase
    .from("mentor_requests")
    .select(
      "id, student_account_id, guardian_account_id, mentor_profile_id, topic, student_message, guardian_note, mentor_response_note, status, created_at, updated_at"
    )
    .eq("guardian_account_id", guardianUser.id);

  const res = query.order
    ? await query.order("created_at", { ascending: false })
    : await query;

  if (res.error) {
    throw new AppError({
      code: "DEPENDENCY_UNAVAILABLE",
      message: "Unable to load mentor requests.",
    });
  }

  return ((res.data ?? []) as RequestRow[]).map(mapRequestRow);
}

export async function decideMentorRequestAsGuardian(
  guardianUser: SessionUser,
  requestId: string,
  input: GuardianRequestDecisionInput,
  deps?: { supabase?: MentorSupabaseLike }
): Promise<MentorRequestRecord> {
  assertAllowedRole(guardianUser, ["guardian", "admin"]);
  const supabase = getAdminClient(deps?.supabase);

  const existingQuery = supabase
    .from("mentor_requests")
    .select(
      "id, student_account_id, guardian_account_id, mentor_profile_id, topic, student_message, guardian_note, mentor_response_note, status, created_at, updated_at"
    )
    .eq("id", requestId);

  const existingRes = existingQuery.maybeSingle
    ? await existingQuery.maybeSingle<RequestRow>()
    : { data: null, error: null };

  if (!existingRes.data || existingRes.data.guardian_account_id !== guardianUser.id) {
    throw new AppError({
      code: "FORBIDDEN",
      message: "You are not authorized to review this mentor request.",
    });
  }

  const nextStatus: MentorRequestStatus =
    input.decision === "approve"
      ? "guardian_approved"
      : input.decision === "decline"
        ? "guardian_declined"
        : "needs_student_info";

  const updateRes = await supabase
    .from("mentor_requests")
    .update({
      status: nextStatus,
      guardian_note: input.guardianNote || null,
    })
    .eq("id", requestId)
    .select(
      "id, student_account_id, guardian_account_id, mentor_profile_id, topic, student_message, guardian_note, mentor_response_note, status, created_at, updated_at"
    )
    .single<RequestRow>();

  if (updateRes.error || !updateRes.data) {
    throw new AppError({
      code: "DEPENDENCY_UNAVAILABLE",
      message: "Could not save your decision.",
    });
  }

  await supabase.from("notifications").insert({
    recipient_account_id: existingRes.data.student_account_id,
    type: "guardian_alert",
    title:
      nextStatus === "guardian_approved"
        ? "Guardian approved your mentor request"
        : nextStatus === "guardian_declined"
          ? "Guardian declined your mentor request"
          : "Guardian asked for more details",
    message: `Your request on "${existingRes.data.topic}" was updated by your guardian.`,
    action_href: "/notifications",
  });

  if (nextStatus === "guardian_approved") {
    const mpRes = await supabase
      .from("mentor_profiles")
      .select("account_id")
      .eq("id", existingRes.data.mentor_profile_id)
      .maybeSingle?.<{ account_id: string }>();

    if (mpRes?.data) {
      await supabase.from("notifications").insert({
        recipient_account_id: mpRes.data.account_id,
        type: "account",
        title: "New guardian-approved guidance enquiry",
        message: `A parent/guardian approved a guidance enquiry on "${existingRes.data.topic}".`,
        action_href: "/mentor/requests",
      });
    }
  }

  logger.info("guardian.mentor_request_decided", {
    guardianId: guardianUser.id,
    requestId,
    nextStatus,
  });

  return mapRequestRow(updateRes.data);
}

export async function listMentorApprovedRequests(
  mentorUser: SessionUser,
  deps?: { supabase?: MentorSupabaseLike }
): Promise<MentorRequestRecord[]> {
  assertAllowedRole(mentorUser, ["mentor", "provider", "admin"]);
  const supabase = await getReadableClient(deps?.supabase);
  if (!supabase) return [];

  const mpRes = await supabase
    .from("mentor_profiles")
    .select("id")
    .eq("account_id", mentorUser.id)
    .maybeSingle?.<{ id: string }>();

  if (!mpRes?.data) return [];

  const reqQuery = supabase
    .from("mentor_requests")
    .select(
      "id, student_account_id, guardian_account_id, mentor_profile_id, topic, student_message, guardian_note, mentor_response_note, status, created_at, updated_at"
    )
    .eq("mentor_profile_id", mpRes.data.id);

  const reqRes = reqQuery.in
    ? await reqQuery.in("status", [
        "guardian_approved",
        "mentor_responded",
        "mentor_declined",
        "closed",
      ])
    : await reqQuery;

  const allowedStatuses = new Set([
    "guardian_approved",
    "mentor_responded",
    "mentor_declined",
    "closed",
  ]);

  return ((reqRes.data ?? []) as RequestRow[])
    .filter((r) => allowedStatuses.has(r.status))
    .map(mapRequestRow);
}

export async function respondToMentorRequestAsMentor(
  mentorUser: SessionUser,
  requestId: string,
  input: MentorResponseInput,
  deps?: { supabase?: MentorSupabaseLike }
): Promise<MentorRequestRecord> {
  assertAllowedRole(mentorUser, ["mentor", "provider", "admin"]);
  const supabase = getAdminClient(deps?.supabase);

  const mpRes = await supabase
    .from("mentor_profiles")
    .select("id, display_name")
    .eq("account_id", mentorUser.id)
    .maybeSingle?.<{ id: string; display_name: string }>();

  if (!mpRes?.data) {
    throw new AppError({
      code: "FORBIDDEN",
      message: "Mentor profile is required before responding to requests.",
    });
  }

  const reqRes = await supabase
    .from("mentor_requests")
    .select(
      "id, student_account_id, guardian_account_id, mentor_profile_id, topic, student_message, guardian_note, mentor_response_note, status, created_at, updated_at"
    )
    .eq("id", requestId)
    .maybeSingle?.<RequestRow>();

  if (!reqRes?.data || reqRes.data.mentor_profile_id !== mpRes.data.id) {
    throw new AppError({
      code: "FORBIDDEN",
      message: "You cannot respond to this request.",
    });
  }

  // Child safety gate: mentor can NEVER respond before guardian approval!
  if (
    reqRes.data.status !== "guardian_approved" &&
    reqRes.data.status !== "mentor_responded"
  ) {
    throw new AppError({
      code: "FORBIDDEN",
      message: "This request has not been approved by a guardian.",
    });
  }

  const nextStatus: MentorRequestStatus =
    input.decision === "respond"
      ? "mentor_responded"
      : input.decision === "decline"
        ? "mentor_declined"
        : "closed";

  const updateRes = await supabase
    .from("mentor_requests")
    .update({
      status: nextStatus,
      mentor_response_note: input.mentorResponseNote,
    })
    .eq("id", requestId)
    .select(
      "id, student_account_id, guardian_account_id, mentor_profile_id, topic, student_message, guardian_note, mentor_response_note, status, created_at, updated_at"
    )
    .single<RequestRow>();

  if (updateRes.error || !updateRes.data) {
    throw new AppError({
      code: "DEPENDENCY_UNAVAILABLE",
      message: "Could not send response right now.",
    });
  }

  // Notify BOTH student and guardian (guardian-visible audit trail)
  for (const recipientId of [
    reqRes.data.student_account_id,
    reqRes.data.guardian_account_id,
  ]) {
    await supabase.from("notifications").insert({
      recipient_account_id: recipientId,
      type: "guardian_alert",
      title: `Mentor response from ${mpRes.data.display_name}`,
      message: `Supervised response recorded for "${reqRes.data.topic}": ${input.mentorResponseNote.slice(0, 140)}`,
      action_href:
        recipientId === reqRes.data.guardian_account_id
          ? "/parent/mentor-requests"
          : "/notifications",
    });
  }

  return mapRequestRow(updateRes.data);
}

export async function blockMentorAccount(
  sessionUser: SessionUser,
  blockedAccountId: string,
  reason: string,
  deps?: { supabase?: MentorSupabaseLike }
): Promise<void> {
  if (sessionUser.id === blockedAccountId) {
    throw new AppError({
      code: "VALIDATION_ERROR",
      message: "Invalid block target.",
    });
  }

  const supabase =
    deps?.supabase ??
    ((await createSupabaseServerClient()) as unknown as MentorSupabaseLike);

  const res = await supabase
    .from("user_blocks")
    .upsert(
      {
        blocker_account_id: sessionUser.id,
        blocked_account_id: blockedAccountId,
        reason,
      },
      { onConflict: "blocker_account_id,blocked_account_id" }
    )
    .select("id")
    .single<{ id: string }>();

  if (res.error) {
    throw new AppError({
      code: "DEPENDENCY_UNAVAILABLE",
      message: "Could not block this profile right now.",
    });
  }
}

export async function reportMentor(
  sessionUser: SessionUser,
  mentorProfileId: string,
  input: ReportOpportunityInput,
  deps?: { supabase?: MentorSupabaseLike }
): Promise<void> {
  const supabase =
    deps?.supabase ??
    ((await createSupabaseServerClient()) as unknown as MentorSupabaseLike);

  const res = await supabase.from("user_reports").insert({
    reporter_account_id: sessionUser.id,
    target_type: "mentor",
    target_id: mentorProfileId,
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
}

export async function verifyMentorAsAdmin(
  adminUser: SessionUser,
  mentorProfileId: string,
  input: VerifyMentorInput,
  deps?: { supabase?: MentorSupabaseLike }
): Promise<MentorPublicProfile> {
  assertAllowedRole(adminUser, ["admin"]);
  const supabase = getAdminClient(deps?.supabase);

  const nowIso = new Date().toISOString();
  const updateRes = await supabase
    .from("mentor_profiles")
    .update({
      verification_status: input.verificationStatus,
      moderation_status: input.moderationStatus,
      verification_scope: input.verificationScope,
      verified_at: input.verificationStatus === "verified" ? nowIso : null,
    })
    .eq("id", mentorProfileId)
    .select(
      "id, account_id, display_name, headline, bio, skills, experience_summary, service_format, city_region, pricing_type, pricing_summary, availability_summary, response_expectation, is_sponsored, verification_status, verification_scope, verified_at, moderation_status"
    )
    .single<MentorRow>();

  if (updateRes.error || !updateRes.data) {
    throw new AppError({
      code: "NOT_FOUND",
      message: "Mentor profile not found.",
    });
  }

  await supabase.from("admin_audit_logs").insert({
    actor_account_id: adminUser.id,
    action: "mentor.verify",
    target_type: "mentor_profile",
    target_id: mentorProfileId,
    metadata: {
      verificationStatus: input.verificationStatus,
      moderationStatus: input.moderationStatus,
    },
  });

  return mapMentorRow(updateRes.data);
}

export async function actOnReportAsAdmin(
  adminUser: SessionUser,
  reportId: string,
  input: ModerateReportInput,
  deps?: { supabase?: MentorSupabaseLike }
): Promise<{ reportId: string; status: string }> {
  assertAllowedRole(adminUser, ["admin"]);
  const supabase = getAdminClient(deps?.supabase);

  const reportRes = await supabase
    .from("user_reports")
    .update({ status: input.status })
    .eq("id", reportId)
    .select("id, target_type, target_id, status")
    .single<{
      id: string;
      target_type: string;
      target_id: string;
      status: string;
    }>();

  if (reportRes.error || !reportRes.data) {
    throw new AppError({ code: "NOT_FOUND", message: "Report not found." });
  }

  if (input.suspendTargetMentor && reportRes.data.target_type === "mentor") {
    await supabase
      .from("mentor_profiles")
      .update({ moderation_status: "suspended" })
      .eq("id", reportRes.data.target_id)
      .select("id")
      .single<{ id: string }>();
  }

  await supabase.from("admin_audit_logs").insert({
    actor_account_id: adminUser.id,
    action: "report.moderate",
    target_type: reportRes.data.target_type,
    target_id: reportRes.data.target_id,
    metadata: {
      reportId,
      status: input.status,
      suspendTargetMentor: input.suspendTargetMentor,
      resolutionNote: input.resolutionNote,
    },
  });

  return { reportId: reportRes.data.id, status: reportRes.data.status };
}
