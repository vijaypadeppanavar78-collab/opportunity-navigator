import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { AdminDashboardView } from "@/features/admin/components/admin-dashboard-view";
import type { AdminOverviewData } from "@/server/services/admin-service";

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: vi.fn(),
    refresh: vi.fn(),
  }),
}));

const sampleOverview: AdminOverviewData = {
  configured: true,
  counts: {
    totalAccounts: 12,
    deletionRequests: 1,
    pendingOpportunities: 2,
    pendingMentors: 1,
    openReports: 1,
    urgentReports: 1,
  },
  analytics: {
    followedInterestsTotal: 15,
    completedActivitiesTotal: 8,
    savedOpportunitiesTotal: 4,
    aiInteractionsTotal: 10,
    aiBlockedOrRedirectedTotal: 2,
  },
  aiKillSwitch: {
    envEnabled: false,
    dbEnabled: false,
    effectiveEnabled: false,
    reason: "Paused by administrator",
  },
  opportunityQueue: [
    {
      id: "opp-1",
      title: "Sample Youth Choir",
      organizerName: "Music Collective",
      sourceUrl: "https://example.org",
      verificationStatus: "submitted",
      deadlineAt: null,
      isSampleDemo: true,
    },
  ],
  mentorQueue: [
    {
      id: "mp-1",
      displayName: "Coach Dev",
      headline: "Football Coach",
      verificationStatus: "pending_review",
      moderationStatus: "active",
    },
  ],
  reportQueue: [
    {
      id: "rep-1",
      targetType: "mentor",
      targetId: "mp-1",
      reasonCategory: "suspicious_contact",
      details: "Requested off-platform messaging.",
      status: "open",
      priority: "safeguarding_urgent",
      assignedOwner: "Safeguarding Lead",
      createdAt: "2026-11-25T00:00:00Z",
    },
  ],
  recentAuditLogs: [
    {
      id: "aud-1",
      actorAccountId: "admin-1",
      action: "opportunity.review",
      targetType: "opportunity",
      createdAt: "2026-11-25T00:00:00Z",
    },
  ],
};

describe("AdminDashboardView", () => {
  it("renders queues, AI kill switch, privacy-preserving analytics, and audit log", () => {
    render(<AdminDashboardView initialData={sampleOverview} />);

    expect(screen.getByText(/ai guidance kill switch/i)).toBeInTheDocument();
    expect(screen.getByText(/privacy-preserving pilot analytics/i)).toBeInTheDocument();
    expect(screen.getByText(/sample youth choir/i)).toBeInTheDocument();
    expect(screen.getByText(/coach dev/i)).toBeInTheDocument();
    expect(screen.getByText(/requested off-platform messaging/i)).toBeInTheDocument();
    expect(screen.getByText("opportunity.review")).toBeInTheDocument();
  });
});
