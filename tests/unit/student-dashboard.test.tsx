import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { AppShell } from "@/components/layout/app-shell";
import { EmptyState, ErrorState, LoadingState } from "@/components/feedback/state-views";
import { StudentDashboard } from "@/features/dashboard/components/student-dashboard";
import type { StudentDashboardData } from "@/types/domain";

vi.mock("next/navigation", () => ({
  usePathname: () => "/dashboard",
  useRouter: () => ({
    push: vi.fn(),
    refresh: vi.fn(),
  }),
}));

const baseData: StudentDashboardData = {
  student: {
    id: "u-1",
    displayName: "Riya",
    role: "student",
    emailVerified: false,
  },
  profileCompletion: {
    completedCount: 2,
    totalCount: 3,
    items: [
      { key: "display_name", label: "Display name added", completed: true },
      {
        key: "email_verified",
        label: "Email address verified",
        completed: false,
        href: "/profile",
      },
      { key: "privacy_reviewed", label: "Privacy notice acknowledged", completed: true },
    ],
  },
  exploreCategories: [
    {
      slug: "sports",
      name: "Sports & Athletics",
      summary: "Football, cricket, athletics, and training paths.",
    },
  ],
  followedInterests: [],
  interestsStatus: "ok",
  continueLearning: [],
  pathwaysStatus: "ok",
  journeySummary: {
    followedInterestsCount: 0,
    completedActivitiesCount: 0,
    savedOpportunitiesCount: 0,
  },
  savedOpportunities: [],
  opportunitiesStatus: "ok",
  recommendedNextSteps: [
    {
      id: "review-privacy",
      title: "Review your account & privacy controls",
      description: "Confirm how student privacy works.",
      href: "/profile",
      ctaLabel: "Open Account & Privacy",
    },
  ],
  notifications: [],
  notificationsStatus: "ok",
};

describe("StudentDashboard and navigation", () => {
  it("renders greeting, empty states, and non-AI starter label", () => {
    render(<StudentDashboard initialData={baseData} />);

    expect(screen.getByRole("heading", { name: /welcome, riya/i })).toBeInTheDocument();
    expect(screen.getByText(/starter guide \(static — not ai-generated\)/i)).toBeInTheDocument();
    expect(screen.getByText(/no interests followed yet/i)).toBeInTheDocument();
    expect(screen.getByText(/no active roadmaps yet/i)).toBeInTheDocument();
    expect(screen.getByText(/no saved opportunities yet/i)).toBeInTheDocument();
    expect(screen.getByText(/you're all caught up/i)).toBeInTheDocument();
  });

  it("renders followed interests when persisted in the student journey", () => {
    render(
      <StudentDashboard
        initialData={{
          ...baseData,
          followedInterests: [
            {
              id: "fi-1",
              interestId: "int-1",
              slug: "football",
              name: "Football",
              categoryName: "Sports & Athletics",
              shortSummary: "Team sport.",
              explorationGoal: "learning",
              alertsEnabled: true,
              updatedAt: "2026-11-25T00:00:00Z",
            },
          ],
          journeySummary: {
            followedInterestsCount: 1,
            completedActivitiesCount: 0,
            savedOpportunitiesCount: 0,
          },
        }}
      />
    );

    expect(screen.getByRole("link", { name: "Football" })).toHaveAttribute(
      "href",
      "/explore/football"
    );
    expect(screen.getByText(/learning & practicing/i)).toBeInTheDocument();
  });

  it("shows degraded notifications alert and allows retry when optional service fails", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        ...baseData,
        notificationsStatus: "ok",
      }),
    });
    vi.stubGlobal("fetch", fetchMock);

    render(
      <StudentDashboard
        initialData={{ ...baseData, notificationsStatus: "unavailable" }}
      />
    );

    expect(screen.getByText(/notifications could not be loaded/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /retry notifications/i }));

    await waitFor(() => {
      expect(screen.getByText(/you're all caught up/i)).toBeInTheDocument();
    });

    vi.unstubAllGlobals();
  });

  it("toggles accessible mobile navigation drawer in AppShell", () => {
    render(
      <AppShell displayName="Riya">
        <div>Body</div>
      </AppShell>
    );

    const toggle = screen.getByRole("button", { name: /open navigation menu/i });
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(toggle);
    expect(toggle).toHaveAttribute("aria-expanded", "true");
    expect(
      screen.getByRole("navigation", { name: /student mobile navigation/i })
    ).toBeInTheDocument();
  });

  it("renders LoadingState, EmptyState, and ErrorState cleanly", () => {
    const onRetry = vi.fn();
    render(
      <div>
        <LoadingState label="Loading dashboard..." />
        <EmptyState title="Empty" description="Nothing here yet." />
        <ErrorState onRetry={onRetry} />
      </div>
    );

    expect(screen.getByText("Loading dashboard...")).toBeInTheDocument();
    expect(screen.getByText("Empty")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /try again/i }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });
});
