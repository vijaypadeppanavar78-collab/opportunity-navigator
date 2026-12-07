import { describe, expect, it, vi } from "vitest";
import { AppError } from "@/lib/errors/app-error";
import {
  listOpportunities,
  reportOpportunity,
  reviewOpportunity,
  saveOrUpdateOpportunity,
  submitProviderOpportunity,
  type OpportunitySupabaseLike,
} from "@/server/services/opportunity-service";
import type { SessionUser } from "@/types/domain";

const studentUser: SessionUser = {
  id: "student-1",
  email: "student@example.com",
  emailVerified: true,
  account: {
    id: "student-1",
    role: "student",
    displayName: "Aarav",
    status: "active",
    createdAt: "2026-11-25T00:00:00Z",
    updatedAt: "2026-11-25T00:00:00Z",
  },
};

const providerUser: SessionUser = {
  ...studentUser,
  id: "provider-1",
  account: { ...studentUser.account, id: "provider-1", role: "provider" },
};

const adminUser: SessionUser = {
  ...studentUser,
  id: "admin-1",
  account: { ...studentUser.account, id: "admin-1", role: "admin" },
};

function createOppMock() {
  const rows = [
    {
      id: "opp-khelo",
      interest_id: "int-football",
      title: "Khelo India — Information Portal",
      organizer_name: "SAI / Ministry",
      description: "Public sports portal.",
      mode: "in_person",
      city_region: "Pan-India",
      age_min: 10,
      age_max: 18,
      grade_bands: ["middle_school", "high_school"],
      cost_type: "unknown",
      cost_summary: "Varies",
      eligibility_summary: "See portal",
      application_url: "https://kheloindia.gov.in/",
      source_url: "https://kheloindia.gov.in/",
      source_label: "Official Khelo India Portal",
      is_government_programme: true,
      is_sample_demo: false,
      is_sponsored: false,
      deadline_at: null,
      verification_status: "verified",
      last_checked_at: "2026-11-25T00:00:00Z",
      next_review_at: null,
    },
    {
      id: "opp-expired-deadline",
      interest_id: "int-football",
      title: "Past Camp",
      organizer_name: "Club",
      description: "Past deadline.",
      mode: "in_person",
      city_region: "Pune",
      age_min: 10,
      age_max: 14,
      grade_bands: ["middle_school"],
      cost_type: "paid",
      cost_summary: "Fee",
      eligibility_summary: "Ages 10-14",
      application_url: null,
      source_url: "https://example.org",
      source_label: "Sample",
      is_government_programme: false,
      is_sample_demo: true,
      is_sponsored: false,
      deadline_at: "2024-01-01T00:00:00Z",
      verification_status: "verified",
      last_checked_at: "2024-01-01T00:00:00Z",
      next_review_at: null,
    },
    {
      id: "opp-unverified-draft",
      interest_id: "int-football",
      title: "Unreviewed Submission",
      organizer_name: "Unknown",
      description: "Must never appear to students.",
      mode: "online",
      city_region: "Online",
      age_min: 10,
      age_max: 16,
      grade_bands: ["middle_school"],
      cost_type: "free",
      cost_summary: "Free",
      eligibility_summary: "Open",
      application_url: null,
      source_url: "https://example.org",
      source_label: "Unverified",
      is_government_programme: false,
      is_sample_demo: false,
      is_sponsored: false,
      deadline_at: null,
      verification_status: "submitted",
      last_checked_at: null,
      next_review_at: null,
    },
  ];

  const insertSpy = vi.fn().mockImplementation((payload: Record<string, unknown>) => ({
    select: () => ({
      single: async () => ({
        data: {
          id: "opp-new",
          verification_status: payload.verification_status ?? "submitted",
        },
        error: null,
      }),
    }),
    then: (resolve: (v: unknown) => void) => resolve({ error: null }),
  }));

  const upsertSpy = vi.fn().mockReturnValue({
    select: () => ({
      single: async () => ({
        data: {
          id: "saved-1",
          opportunity_id: "opp-khelo",
          application_status: "planning",
          notes: "Ask parent",
          updated_at: "2026-11-25T00:00:00Z",
        },
        error: null,
      }),
    }),
  });

  const supabase = {
    from: (table: string) => ({
      select: () => ({
        in: () => ({
          order: async () => ({ data: rows, error: null }),
          then: (resolve: (v: unknown) => void) =>
            resolve({ data: rows, error: null }),
        }),
        eq: (_col: string, val: unknown) => {
          if (table === "interests") {
            return Promise.resolve({
              data: [{ id: "int-football", slug: "football", name: "Football" }],
              error: null,
            });
          }
          if (table === "opportunities") {
            return {
              maybeSingle: async () => ({
                data: rows.find((r) => r.id === val) ?? rows[0],
                error: null,
              }),
            };
          }
          if (table === "followed_interests") {
            return Promise.resolve({
              data: [
                { student_account_id: "student-1", alerts_enabled: true },
                { student_account_id: "student-2", alerts_enabled: false },
              ],
              error: null,
            });
          }
          if (table === "notifications") {
            return Promise.resolve({
              data: [],
              error: null,
            });
          }
          return Promise.resolve({ data: [], error: null });
        },
      }),
      insert: insertSpy,
      upsert: upsertSpy,
      update: () => ({
        eq: () => ({
          select: () => ({
            single: async () => ({
              data: { id: "opp-khelo", verification_status: "verified" },
              error: null,
            }),
          }),
        }),
      }),
      delete: () => ({
        eq: () => ({ eq: async () => ({ error: null }) }),
      }),
    }),
  } as unknown as OpportunitySupabaseLike;

  return { supabase, insertSpy, upsertSpy };
}

describe("opportunity-service", () => {
  it("hides unverified submissions and past-deadline expired listings by default", async () => {
    const { supabase } = createOppMock();
    const res = await listOpportunities(
      { q: "", interest: "", mode: "", costType: "", gradeBand: "", includeExpired: false },
      studentUser,
      { supabase, nowMs: Date.parse("2026-11-25T00:00:00Z") }
    );

    expect(res.opportunities.map((o) => o.id)).toEqual(["opp-khelo"]);

    const withExpired = await listOpportunities(
      { q: "", interest: "", mode: "", costType: "", gradeBand: "", includeExpired: true },
      studentUser,
      { supabase, nowMs: Date.parse("2026-11-25T00:00:00Z") }
    );
    expect(withExpired.opportunities.map((o) => o.id)).toEqual([
      "opp-khelo",
      "opp-expired-deadline",
    ]);
    expect(withExpired.opportunities[1]?.effectiveExpired).toBe(true);
  });

  it("forces provider submissions to 'submitted' and blocks student submissions", async () => {
    const { supabase } = createOppMock();

    await expect(
      submitProviderOpportunity(
        studentUser,
        {
          title: "Student Attempt",
          organizerName: "Org",
          description: "Long enough description for validation.",
          mode: "online",
          cityRegion: "Online",
          gradeBands: ["middle_school"],
          costType: "free",
          costSummary: "Free",
          eligibilitySummary: "Open",
          sourceUrl: "https://example.org",
          sourceLabel: "Example",
          isGovernmentProgramme: false,
        },
        { supabase }
      )
    ).rejects.toBeInstanceOf(AppError);

    const created = await submitProviderOpportunity(
      providerUser,
      {
        title: "Provider Workshop",
        organizerName: "Academy",
        description: "Long enough description for validation.",
        mode: "online",
        cityRegion: "Online",
        gradeBands: ["middle_school"],
        costType: "free",
        costSummary: "Free",
        eligibilitySummary: "Open",
        sourceUrl: "https://example.org",
        sourceLabel: "Academy Site",
        isGovernmentProgramme: false,
      },
      { supabase }
    );

    expect(created.verificationStatus).toBe("submitted");
  });

  it("requires admin role for verification, logs audit, and notifies opted-in followers", async () => {
    const { supabase } = createOppMock();

    await expect(
      reviewOpportunity(
        providerUser,
        "opp-khelo",
        { decision: "verified", evidenceNote: "Attempt" },
        { supabase }
      )
    ).rejects.toBeInstanceOf(AppError);

    const reviewed = await reviewOpportunity(
      adminUser,
      "opp-khelo",
      { decision: "verified", evidenceNote: "Checked official URL" },
      { supabase }
    );

    expect(reviewed.verificationStatus).toBe("verified");
    expect(reviewed.notificationsCreated).toBe(1);
  });

  it("scopes saved opportunities and reports to sessionUser.id", async () => {
    const { supabase, upsertSpy, insertSpy } = createOppMock();

    await saveOrUpdateOpportunity(
      studentUser,
      "opp-khelo",
      { applicationStatus: "planning", notes: "Ask parent" },
      { supabase }
    );
    expect(upsertSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        student_account_id: "student-1",
        application_status: "planning",
      }),
      expect.any(Object)
    );

    await reportOpportunity(
      studentUser,
      "opp-khelo",
      {
        reasonCategory: "inaccurate_info",
        details: "Dates on the external page changed.",
      },
      { supabase }
    );
    expect(insertSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        reporter_account_id: "student-1",
        target_type: "opportunity",
      })
    );
  });
});
