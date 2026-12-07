import { describe, expect, it, vi } from "vitest";
import { AppError } from "@/lib/errors/app-error";
import {
  getStudentDashboardData,
  type DashboardSupabaseLike,
} from "@/server/services/dashboard-service";
import type { SessionUser } from "@/types/domain";

const studentA: SessionUser = {
  id: "student-a-uuid",
  email: "a@example.com",
  emailVerified: true,
  account: {
    id: "student-a-uuid",
    role: "student",
    displayName: "Aarav",
    status: "active",
    createdAt: "2026-11-25T00:00:00Z",
    updatedAt: "2026-11-25T00:00:00Z",
  },
};

describe("dashboard-service", () => {
  it("scopes notification queries strictly to the authenticated student id", async () => {
    const eqSpy = vi.fn().mockReturnValue({
      order: () => ({
        limit: async () => ({
          data: [
            {
              id: "n-1",
              type: "account",
              title: "Welcome",
              message: "Account created.",
              action_href: "/profile",
              read_at: null,
              created_at: "2026-11-25T00:00:00Z",
            },
          ],
          error: null,
        }),
      }),
    });

    const supabase: DashboardSupabaseLike = {
      from: () => ({
        select: () => ({
          eq: eqSpy,
        }),
      }),
    };

    const data = await getStudentDashboardData(studentA, { supabase });
    expect(eqSpy).toHaveBeenCalledWith("recipient_account_id", "student-a-uuid");
    expect(data.student.displayName).toBe("Aarav");
    expect(data.notifications).toHaveLength(1);
    expect(data.notificationsStatus).toBe("ok");
    // No fake opportunities or followed interests in Phase 2
    expect(data.savedOpportunities).toEqual([]);
    expect(data.followedInterests).toEqual([]);
    expect(data.continueLearning).toEqual([]);
  });

  it("degrades gracefully when optional notifications service fails", async () => {
    const supabase: DashboardSupabaseLike = {
      from: () => ({
        select: () => ({
          eq: () => ({
            order: () => ({
              limit: async () => ({
                data: null,
                error: { message: "connection timeout" },
              }),
            }),
          }),
        }),
      }),
    };

    const data = await getStudentDashboardData(studentA, { supabase });
    expect(data.notificationsStatus).toBe("unavailable");
    expect(data.notifications).toEqual([]);
    expect(data.student.displayName).toBe("Aarav");
    expect(data.exploreCategories.length).toBeGreaterThan(0);
  });

  it("rejects inactive accounts", async () => {
    const suspended: SessionUser = {
      ...studentA,
      account: { ...studentA.account, status: "suspended" },
    };

    await expect(getStudentDashboardData(suspended)).rejects.toBeInstanceOf(AppError);
  });
});
