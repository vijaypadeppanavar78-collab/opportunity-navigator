import { describe, expect, it, vi } from "vitest";
import { AppError } from "@/lib/errors/app-error";
import type { GuardianSupabaseLike } from "@/server/services/guardian-service";
import {
  actOnReportAsAdmin,
  createMentorRequest,
  decideMentorRequestAsGuardian,
  listMentorApprovedRequests,
  listVerifiedMentors,
  respondToMentorRequestAsMentor,
  submitMentorApplication,
  verifyMentorAsAdmin,
  type MentorSupabaseLike,
} from "@/server/services/mentor-service";
import type { SessionUser } from "@/types/domain";

const studentUser: SessionUser = {
  id: "student-1",
  email: "student@example.com",
  emailVerified: true,
  account: {
    id: "student-1",
    role: "student",
    displayName: "Riya",
    status: "active",
    createdAt: "2026-11-25T00:00:00Z",
    updatedAt: "2026-11-25T00:00:00Z",
  },
};

const guardianUser: SessionUser = {
  ...studentUser,
  id: "guardian-1",
  account: { ...studentUser.account, id: "guardian-1", role: "guardian", displayName: "Meera" },
};

const mentorUser: SessionUser = {
  ...studentUser,
  id: "mentor-acc-1",
  account: { ...studentUser.account, id: "mentor-acc-1", role: "mentor", displayName: "Coach Dev" },
};

const adminUser: SessionUser = {
  ...studentUser,
  id: "admin-1",
  account: { ...studentUser.account, id: "admin-1", role: "admin", displayName: "Admin" },
};

function createMentorMock(opts?: {
  requestStatus?: string;
  guardianConsented?: boolean;
}) {
  const mentors = [
    {
      id: "mp-verified",
      account_id: "mentor-acc-1",
      display_name: "Coach Dev",
      headline: "Football Coach",
      bio: "Youth coach.",
      skills: ["Football"],
      experience_summary: "8 years",
      service_format: "in_person",
      city_region: "Bengaluru",
      pricing_type: "free",
      pricing_summary: "Free",
      availability_summary: "Weekends",
      response_expectation: "2 days",
      is_sponsored: false,
      verification_status: "verified",
      verification_scope: "ID and coaching license checked",
      verified_at: "2026-11-25T00:00:00Z",
      moderation_status: "active",
    },
    {
      id: "mp-unverified",
      account_id: "mentor-acc-2",
      display_name: "Unverified Person",
      headline: "Pending",
      bio: "Should not appear.",
      skills: ["Music"],
      experience_summary: "1 year",
      service_format: "online",
      city_region: "Online",
      pricing_type: "paid",
      pricing_summary: "Paid",
      availability_summary: "Daily",
      response_expectation: "1 day",
      is_sponsored: false,
      verification_status: "pending_review",
      verification_scope: "Pending",
      verified_at: null,
      moderation_status: "active",
    },
    {
      id: "mp-blocked",
      account_id: "mentor-acc-blocked",
      display_name: "Blocked Coach",
      headline: "Blocked",
      bio: "Blocked by user.",
      skills: ["Art"],
      experience_summary: "5 years",
      service_format: "online",
      city_region: "Online",
      pricing_type: "free",
      pricing_summary: "Free",
      availability_summary: "Weekends",
      response_expectation: "3 days",
      is_sponsored: false,
      verification_status: "verified",
      verification_scope: "Checked",
      verified_at: "2026-11-25T00:00:00Z",
      moderation_status: "active",
    },
  ];

  const reqRow = {
    id: "req-1",
    student_account_id: "student-1",
    guardian_account_id: "guardian-1",
    mentor_profile_id: "mp-verified",
    topic: "Football drills",
    student_message: "Looking for safe beginner passing drills.",
    guardian_note: null,
    mentor_response_note: null,
    status: opts?.requestStatus ?? "pending_guardian_approval",
    created_at: "2026-11-25T00:00:00Z",
    updated_at: "2026-11-25T00:00:00Z",
  };

  const upsertSpy = vi.fn().mockImplementation((payload: Record<string, unknown>) => ({
    select: () => ({
      single: async () => ({
        data: { ...mentors[1], ...payload },
        error: null,
      }),
    }),
  }));

  const insertSpy = vi.fn().mockImplementation((payload: Record<string, unknown>) => ({
    select: () => ({
      single: async () => ({
        data: { ...reqRow, ...payload },
        error: null,
      }),
    }),
    then: (resolve: (v: unknown) => void) => resolve({ error: null }),
  }));

  const supabase = {
    from: (table: string) => ({
      select: () => ({
        eq: (_col: string, val: unknown) => {
          if (table === "mentor_profiles") {
            return {
              eq: () => Promise.resolve({ data: mentors, error: null }),
              maybeSingle: async () => ({
                data: mentors.find((m) => m.id === val || m.account_id === val) ?? mentors[0],
                error: null,
              }),
            };
          }
          if (table === "user_blocks") {
            return {
              eq: () => ({
                maybeSingle: async () => ({ data: null, error: null }),
              }),
              then: (resolve: (v: unknown) => void) =>
                resolve({
                  data: [{ blocked_account_id: "mentor-acc-blocked" }],
                  error: null,
                }),
            };
          }
          if (table === "mentor_requests") {
            return {
              in: async () => ({ data: [reqRow], error: null }),
              maybeSingle: async () => ({ data: reqRow, error: null }),
              then: (resolve: (v: unknown) => void) =>
                resolve({ data: [reqRow], error: null }),
            };
          }
          return Promise.resolve({ data: [], error: null });
        },
      }),
      insert: insertSpy,
      upsert: upsertSpy,
      update: (vals: Record<string, unknown>) => ({
        eq: () => ({
          select: () => ({
            single: async () => ({
              data:
                table === "mentor_profiles"
                  ? { ...mentors[0], ...vals }
                  : table === "user_reports"
                    ? { id: "rep-1", target_type: "mentor", target_id: "mp-verified", status: vals.status }
                    : { ...reqRow, ...vals },
              error: null,
            }),
          }),
        }),
      }),
    }),
  } as unknown as MentorSupabaseLike;

  const guardianSupabase = {
    from: (table: string) => ({
      select: () => ({
        eq: () => {
          if (table === "guardian_student_links") {
            return {
              eq: () => ({
                maybeSingle: async () => ({
                  data:
                    opts?.guardianConsented === false
                      ? null
                      : { guardian_account_id: "guardian-1", status: "active" },
                  error: null,
                }),
              }),
            };
          }
          return {
            order: async () => ({
              data:
                opts?.guardianConsented === false
                  ? []
                  : [{ status: "granted" }],
              error: null,
            }),
          };
        },
      }),
    }),
  } as unknown as GuardianSupabaseLike;

  return { supabase, guardianSupabase, upsertSpy, insertSpy };
}

describe("mentor child-safety and verification flows", () => {
  it("excludes unverified and user-blocked mentors from directory", async () => {
    const { supabase } = createMentorMock();
    const res = await listVerifiedMentors({}, studentUser, { supabase });

    expect(res.mentors.map((m) => m.id)).toEqual(["mp-verified"]);
  });

  it("forces mentor applications to pending_review so providers cannot self-verify", async () => {
    const { supabase, upsertSpy } = createMentorMock();
    const profile = await submitMentorApplication(
      mentorUser,
      {
        displayName: "Coach Dev",
        headline: "Football Coach",
        bio: "Experienced youth sports coach focusing on safety.",
        skills: ["Football"],
        experienceSummary: "8 years coaching",
        serviceFormat: "in_person",
        cityRegion: "Bengaluru",
        pricingType: "free",
        pricingSummary: "Free",
        availabilitySummary: "Weekends",
        responseExpectation: "3 days",
        credentialTitle: "",
        credentialIssuer: "",
      },
      { supabase }
    );

    expect(profile.verificationStatus).toBe("pending_review");
    expect(upsertSpy).toHaveBeenCalledWith(
      expect.objectContaining({ verification_status: "pending_review" }),
      expect.any(Object)
    );
  });

  it("blocks mentor request when student lacks active guardian consent", async () => {
    const { supabase, guardianSupabase } = createMentorMock({
      guardianConsented: false,
    });

    await expect(
      createMentorRequest(
        studentUser,
        {
          mentorProfileId: "mp-verified",
          topic: "Football drills",
          studentMessage: "Would like beginner guidance please.",
        },
        { supabase, guardianSupabase }
      )
    ).rejects.toBeInstanceOf(AppError);
  });

  it("routes mentor requests to pending_guardian_approval and hides unapproved requests from mentors", async () => {
    const { supabase, guardianSupabase } = createMentorMock({
      requestStatus: "pending_guardian_approval",
      guardianConsented: true,
    });

    const created = await createMentorRequest(
      studentUser,
      {
        mentorProfileId: "mp-verified",
        topic: "Football drills",
        studentMessage: "Would like beginner guidance please.",
      },
      { supabase, guardianSupabase }
    );
    expect(created.status).toBe("pending_guardian_approval");

    const visibleToMentorBeforeApproval = await listMentorApprovedRequests(mentorUser, {
      supabase,
    });
    expect(visibleToMentorBeforeApproval).toEqual([]);

    await expect(
      respondToMentorRequestAsMentor(
        mentorUser,
        "req-1",
        {
          decision: "respond",
          mentorResponseNote: "Trying to bypass guardian approval.",
        },
        { supabase }
      )
    ).rejects.toBeInstanceOf(AppError);
  });

  it("allows guardian approval and then supervised mentor response", async () => {
    const { supabase } = createMentorMock({ requestStatus: "guardian_approved" });

    const approved = await decideMentorRequestAsGuardian(
      guardianUser,
      "req-1",
      { decision: "approve", guardianNote: "Please keep sessions weekend-only." },
      { supabase }
    );
    expect(approved.status).toBe("guardian_approved");

    const responded = await respondToMentorRequestAsMentor(
      mentorUser,
      "req-1",
      {
        decision: "respond",
        mentorResponseNote: "Happy to share a beginner warm-up guide on weekends.",
      },
      { supabase }
    );
    expect(responded.status).toBe("mentor_responded");
  });

  it("enforces admin role on mentor verification and report moderation", async () => {
    const { supabase } = createMentorMock();

    await expect(
      verifyMentorAsAdmin(
        mentorUser,
        "mp-verified",
        {
          verificationStatus: "verified",
          moderationStatus: "active",
          verificationScope: "Self attempt",
        },
        { supabase }
      )
    ).rejects.toBeInstanceOf(AppError);

    const moderated = await actOnReportAsAdmin(
      adminUser,
      "rep-1",
      {
        status: "resolved",
        suspendTargetMentor: true,
        resolutionNote: "Suspended pending safeguarding review.",
      },
      { supabase }
    );
    expect(moderated.status).toBe("resolved");
  });
});
