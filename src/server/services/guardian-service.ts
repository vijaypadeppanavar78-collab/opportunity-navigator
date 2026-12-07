import { usernameToAuthEmail } from "@/features/auth/schemas";
import type { LinkChildInput } from "@/features/mentors/schemas";
import { assertAllowedRole } from "@/lib/auth/permissions";
import { isSupabaseConfigured } from "@/lib/config/env";
import { AppError } from "@/lib/errors/app-error";
import { logger } from "@/lib/logging/logger";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { LinkedChildSummary, SessionUser } from "@/types/domain";

export type GuardianSupabaseLike = {
  auth?: {
    admin?: {
      listUsers: () => Promise<{
        data: { users: Array<{ id: string; email?: string }> };
        error: { message: string } | null;
      }>;
    };
  };
  from: (table: string) => {
    select: (columns: string) => {
      eq: (col: string, val: unknown) => {
        eq?: (col: string, val: unknown) => {
          maybeSingle?: <T>() => Promise<{ data: T | null; error: { message: string } | null }>;
          order?: (col: string, opts: { ascending: boolean }) => Promise<{
            data: unknown[] | null;
            error: { message: string } | null;
          }>;
        };
        order?: (col: string, opts: { ascending: boolean }) => Promise<{
          data: unknown[] | null;
          error: { message: string } | null;
        }>;
        maybeSingle?: <T>() => Promise<{ data: T | null; error: { message: string } | null }>;
      } & PromiseLike<{ data: unknown[] | null; error: { message: string } | null }>;
    };
    upsert: (
      values: Record<string, unknown>,
      opts?: { onConflict?: string }
    ) => {
      select: (columns: string) => {
        single: <T>() => Promise<{ data: T | null; error: { message: string } | null }>;
      };
    };
    insert: (
      values: Record<string, unknown>
    ) => PromiseLike<{ error: { message: string } | null }>;
  };
};

function resolveAdminClient(provided?: GuardianSupabaseLike): GuardianSupabaseLike {
  if (provided) return provided;
  if (!isSupabaseConfigured()) {
    throw new AppError({
      code: "CONFIGURATION_ERROR",
      message: "Database service is not configured yet.",
    });
  }
  return createSupabaseAdminClient() as unknown as GuardianSupabaseLike;
}

export async function listLinkedChildren(
  guardianUser: SessionUser,
  deps?: { supabase?: GuardianSupabaseLike }
): Promise<LinkedChildSummary[]> {
  assertAllowedRole(guardianUser, ["guardian", "admin"]);

  if (!deps?.supabase && !isSupabaseConfigured()) return [];
  const supabase =
    deps?.supabase ??
    ((await createSupabaseServerClient()) as unknown as GuardianSupabaseLike);

  const linksRes = await supabase
    .from("guardian_student_links")
    .select("id, student_account_id, status")
    .eq("guardian_account_id", guardianUser.id);

  if (linksRes.error) {
    throw new AppError({
      code: "DEPENDENCY_UNAVAILABLE",
      message: "Unable to load linked child profiles.",
    });
  }

  const links = (linksRes.data ?? []) as Array<{
    id: string;
    student_account_id: string;
    status: "pending" | "active" | "revoked";
  }>;

  const summaries: LinkedChildSummary[] = [];
  for (const link of links) {
    const accountRes = await supabase
      .from("accounts")
      .select("id, display_name")
      .eq("id", link.student_account_id)
      .maybeSingle?.<{ id: string; display_name: string }>();

    const consentQuery = supabase
      .from("consent_records")
      .select("status, consent_version, granted_at")
      .eq("student_account_id", link.student_account_id);

    const consentRes = consentQuery.order
      ? await consentQuery.order("granted_at", { ascending: false })
      : await consentQuery;

    const latestConsent = ((consentRes.data ?? []) as Array<{
      status: "granted" | "withdrawn";
      consent_version: string;
    }>)[0];

    summaries.push({
      linkId: link.id,
      studentAccountId: link.student_account_id,
      studentDisplayName: accountRes?.data?.display_name ?? "Student Explorer",
      linkStatus: link.status,
      consentGranted: latestConsent?.status === "granted",
      consentVersion: latestConsent?.consent_version ?? null,
    });
  }

  return summaries;
}

export async function linkChildByEmail(
  guardianUser: SessionUser,
  input: LinkChildInput,
  deps?: { supabase?: GuardianSupabaseLike }
): Promise<{ studentAccountId: string; consentGranted: boolean }> {
  assertAllowedRole(guardianUser, ["guardian", "admin"]);
  const admin = resolveAdminClient(deps?.supabase);

  const usersRes = await admin.auth?.admin?.listUsers();
  if (!usersRes || usersRes.error) {
    throw new AppError({
      code: "DEPENDENCY_UNAVAILABLE",
      message: "Could not look up student account right now.",
    });
  }

  const normalizedInput = input.studentEmail.trim().toLowerCase();
  const targetAuthEmail = usernameToAuthEmail(normalizedInput);

  const matchedUser = usersRes.data.users.find(
    (u) =>
      u.email?.toLowerCase() === targetAuthEmail ||
      u.email?.toLowerCase() === normalizedInput
  );

  if (!matchedUser) {
    throw new AppError({
      code: "NOT_FOUND",
      message: "No student account was found with that username.",
    });
  }

  if (matchedUser.id === guardianUser.id) {
    throw new AppError({
      code: "VALIDATION_ERROR",
      message: "You cannot link your own guardian account as a student.",
    });
  }

  const accountRes = await admin
    .from("accounts")
    .select("id, role, status")
    .eq("id", matchedUser.id)
    .maybeSingle?.<{ id: string; role: string; status: string }>();

  if (!accountRes?.data || accountRes.data.role !== "student") {
    throw new AppError({
      code: "VALIDATION_ERROR",
      message: "Only student accounts can be linked to a guardian.",
    });
  }

  const linkRes = await admin
    .from("guardian_student_links")
    .upsert(
      {
        guardian_account_id: guardianUser.id,
        student_account_id: matchedUser.id,
        relationship: input.relationship,
        status: "active",
      },
      { onConflict: "guardian_account_id,student_account_id" }
    )
    .select("id")
    .single<{ id: string }>();

  if (linkRes.error || !linkRes.data) {
    throw new AppError({
      code: "DEPENDENCY_UNAVAILABLE",
      message: "Could not save guardian link.",
    });
  }

  if (input.grantConsent) {
    await admin.from("consent_records").insert({
      student_account_id: matchedUser.id,
      guardian_account_id: guardianUser.id,
      consent_type: "platform_and_mentor_mediation",
      consent_version: "v1.0",
      status: "granted",
    });
  }

  await admin.from("notifications").insert({
    recipient_account_id: matchedUser.id,
    type: "guardian_alert",
    title: "Parent / Guardian linked",
    message: `${guardianUser.account.displayName} linked as your guardian and updated consent settings.`,
    action_href: "/profile",
  });

  logger.info("guardian.child_linked", {
    guardianId: guardianUser.id,
    studentId: matchedUser.id,
    consentGranted: input.grantConsent,
  });

  return {
    studentAccountId: matchedUser.id,
    consentGranted: input.grantConsent,
  };
}

export async function updateChildConsent(
  guardianUser: SessionUser,
  studentAccountId: string,
  grantConsent: boolean,
  deps?: { supabase?: GuardianSupabaseLike }
): Promise<{ status: "granted" | "withdrawn" }> {
  assertAllowedRole(guardianUser, ["guardian", "admin"]);
  const admin = resolveAdminClient(deps?.supabase);

  const linkChain = admin
    .from("guardian_student_links")
    .select("id, status")
    .eq("guardian_account_id", guardianUser.id);

  const linkRes = linkChain.eq
    ? await linkChain.eq("student_account_id", studentAccountId).maybeSingle?.<{
        id: string;
        status: string;
      }>()
    : await linkChain.maybeSingle?.<{ id: string; status: string }>();

  if (!linkRes?.data || linkRes.data.status !== "active") {
    throw new AppError({
      code: "FORBIDDEN",
      message: "No active guardian relationship found for this student.",
    });
  }

  const nextStatus = grantConsent ? "granted" : "withdrawn";
  const insertRes = await admin.from("consent_records").insert({
    student_account_id: studentAccountId,
    guardian_account_id: guardianUser.id,
    consent_type: "platform_and_mentor_mediation",
    consent_version: "v1.0",
    status: nextStatus,
    ...(grantConsent ? {} : { withdrawn_at: new Date().toISOString() }),
  });

  if (insertRes.error) {
    throw new AppError({
      code: "DEPENDENCY_UNAVAILABLE",
      message: "Could not update consent record.",
    });
  }

  logger.info("guardian.consent_updated", {
    guardianId: guardianUser.id,
    studentId: studentAccountId,
    status: nextStatus,
  });

  return { status: nextStatus };
}

export async function getActiveGuardianAndConsentForStudent(
  studentAccountId: string,
  deps?: { supabase?: GuardianSupabaseLike }
): Promise<{ guardianAccountId: string; consentGranted: boolean } | null> {
  const admin = resolveAdminClient(deps?.supabase);

  const linkChain = admin
    .from("guardian_student_links")
    .select("guardian_account_id, status")
    .eq("student_account_id", studentAccountId);

  const linkRes = linkChain.eq
    ? await linkChain.eq("status", "active").maybeSingle?.<{
        guardian_account_id: string;
        status: string;
      }>()
    : await linkChain.maybeSingle?.<{ guardian_account_id: string; status: string }>();

  if (!linkRes?.data) return null;

  const consentQuery = admin
    .from("consent_records")
    .select("status, granted_at")
    .eq("student_account_id", studentAccountId);

  const consentRes = consentQuery.order
    ? await consentQuery.order("granted_at", { ascending: false })
    : await consentQuery;

  const latest = ((consentRes.data ?? []) as Array<{ status: string }>)[0];

  return {
    guardianAccountId: linkRes.data.guardian_account_id,
    consentGranted: latest?.status === "granted",
  };
}
