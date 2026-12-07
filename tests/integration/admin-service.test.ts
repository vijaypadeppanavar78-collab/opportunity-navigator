import { describe, expect, it, vi } from "vitest";
import { AppError } from "@/lib/errors/app-error";
import {
  escalateReportAsAdmin,
  expireStaleOpportunities,
  getAdminOverviewData,
  type AdminSupabaseLike,
} from "@/server/services/admin-service";
import {
  exportOwnAccountData,
  type PrivacySupabaseLike,
} from "@/server/services/privacy-service";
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

const adminUser: SessionUser = {
  ...studentUser,
  id: "admin-1",
  account: { ...studentUser.account, id: "admin-1", role: "admin", displayName: "Admin" },
};

function createAdminMock() {
  const insertSpy = vi.fn().mockResolvedValue({ error: null });
  const updateSpy = vi.fn().mockImplementation((vals: Record<string, unknown>) => ({
    eq: () => ({
      select: () => ({
        single: async () => ({
          data: {
            id: "rep-1",
            priority: vals.priority ?? "safeguarding_urgent",
            assigned_owner: vals.assigned_owner ?? "Safeguarding Lead",
          },
          error: null,
        }),
      }),
    }),
  }));

  const supabase = {
    from: (table: string) => ({
      select: () => {
        if (table === "platform_settings") {
          return {
            eq: () => ({
              maybeSingle: async () => ({
                data: { value_json: { enabled: false, reason: "Paused" } },
                error: null,
              }),
            }),
          };
        }
        if (table === "opportunities") {
          return Promise.resolve({
            data: [
              {
                id: "opp-stale",
                title: "Past Camp",
                organizer_name: "Org",
                source_url: "https://example.org",
                verification_status: "verified",
                deadline_at: "2024-01-01T00:00:00Z",
                is_sample_demo: false,
              },
              {
                id: "opp-submitted",
                title: "Pending",
                organizer_name: "Org",
                source_url: "https://example.org",
                verification_status: "submitted",
                deadline_at: null,
                is_sample_demo: false,
              },
            ],
            error: null,
          });
        }
        if (table === "user_reports") {
          return Promise.resolve({
            data: [
              {
                id: "rep-1",
                target_type: "mentor",
                target_id: "mp-1",
                reason_category: "suspicious_contact",
                details: "Asked for personal phone.",
                status: "open",
                priority: "safeguarding_urgent",
                assigned_owner: "Safeguarding Lead",
                created_at: "2026-11-25T00:00:00Z",
              },
            ],
            error: null,
          });
        }
        if (table === "ai_interaction_logs") {
          return Promise.resolve({
            data: [{ id: "1", safety_outcome: "blocked_input" }],
            error: null,
          });
        }
        return Promise.resolve({ data: [{ id: "row-1", status: "completed" }], error: null });
      },
      insert: insertSpy,
      update: updateSpy,
    }),
  } as unknown as AdminSupabaseLike;

  return { supabase, insertSpy, updateSpy };
}

describe("admin-service & privacy-service", () => {
  it("forbids non-admin users from accessing admin overview, expiry sweep, and escalation", async () => {
    const { supabase } = createAdminMock();

    await expect(getAdminOverviewData(studentUser, { supabase })).rejects.toBeInstanceOf(
      AppError
    );
    await expect(expireStaleOpportunities(studentUser, { supabase })).rejects.toBeInstanceOf(
      AppError
    );
    await expect(
      escalateReportAsAdmin(
        studentUser,
        "rep-1",
        { assignedOwner: "Lead", escalationNote: "Urgent" },
        { supabase }
      )
    ).rejects.toBeInstanceOf(AppError);
  });

  it("loads aggregate operational counts and analytics for admins", async () => {
    const { supabase } = createAdminMock();
    const overview = await getAdminOverviewData(adminUser, { supabase });

    expect(overview.configured).toBe(true);
    expect(overview.counts.pendingOpportunities).toBe(1);
    expect(overview.counts.urgentReports).toBe(1);
    expect(overview.analytics.aiBlockedOrRedirectedTotal).toBe(1);
  });

  it("expires past-deadline opportunities and writes audit logs", async () => {
    const { supabase, insertSpy } = createAdminMock();
    const res = await expireStaleOpportunities(adminUser, {
      supabase,
      nowMs: Date.parse("2026-11-25T00:00:00Z"),
    });

    expect(res.expiredCount).toBe(1);
    expect(insertSpy).toHaveBeenCalledWith(
      expect.objectContaining({ action: "opportunity.expire_stale_sweep" })
    );
  });

  it("escalates safeguarding reports with a named owner and audit entry", async () => {
    const { supabase, insertSpy } = createAdminMock();
    const res = await escalateReportAsAdmin(
      adminUser,
      "rep-1",
      {
        assignedOwner: "Safeguarding Lead",
        escalationNote: "Needs immediate safeguarding review.",
      },
      { supabase }
    );

    expect(res.priority).toBe("safeguarding_urgent");
    expect(res.assignedOwner).toBe("Safeguarding Lead");
    expect(insertSpy).toHaveBeenCalledWith(
      expect.objectContaining({ action: "report.safeguarding_escalate" })
    );
  });

  it("scopes data export strictly to sessionUser.id", async () => {
    const eqSpy = vi.fn().mockResolvedValue({ data: [], error: null });
    const privacySupabase: PrivacySupabaseLike = {
      from: () => ({
        select: () => ({
          eq: eqSpy,
        }),
        insert: vi.fn().mockResolvedValue({ error: null }),
      }),
    };

    const exported = await exportOwnAccountData(studentUser, {
      supabase: privacySupabase,
    });
    expect(exported.account.id).toBe("student-1");
    expect(eqSpy).toHaveBeenCalledWith("account_id", "student-1");
    expect(eqSpy).toHaveBeenCalledWith("student_account_id", "student-1");
    expect(eqSpy).toHaveBeenCalledWith("recipient_account_id", "student-1");
  });
});
