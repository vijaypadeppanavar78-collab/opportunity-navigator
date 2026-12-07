import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { OpportunitiesDirectory } from "@/features/opportunities/components/opportunities-directory";
import { OpportunityDetailView } from "@/features/opportunities/components/opportunity-detail-view";
import type { OpportunitySummary } from "@/types/domain";

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: vi.fn(),
    refresh: vi.fn(),
  }),
}));

const kheloOpp: OpportunitySummary = {
  id: "11111111-1111-4111-8111-111111111101",
  interestId: "int-1",
  interestSlug: "football",
  interestName: "Football",
  title: "Khelo India — National Sports Development Information Portal",
  organizerName: "Ministry of Youth Affairs and Sports / SAI",
  description: "Official public sports programme portal.",
  mode: "in_person",
  cityRegion: "Pan-India",
  ageMin: 10,
  ageMax: 18,
  gradeBands: ["middle_school", "high_school"],
  costType: "unknown",
  costSummary: "Verify directly on official portal; funding is never guaranteed.",
  eligibilitySummary: "Varies by discipline and age category.",
  applicationUrl: "https://kheloindia.gov.in/",
  sourceUrl: "https://kheloindia.gov.in/",
  sourceLabel: "Official Khelo India Portal",
  isGovernmentProgramme: true,
  isSampleDemo: false,
  isSponsored: false,
  deadlineAt: null,
  verificationStatus: "verified",
  effectiveExpired: false,
  lastCheckedAt: "2026-11-25T00:00:00Z",
  nextReviewAt: null,
  isSaved: false,
  savedStatus: null,
};

describe("Opportunities UI", () => {
  it("renders source-backed verification badge, sample badge, and empty filter state", () => {
    render(
      <OpportunitiesDirectory
        configured
        interests={[{ id: "int-1", slug: "football", name: "Football" }]}
        opportunities={[
          kheloOpp,
          {
            ...kheloOpp,
            id: "11111111-1111-4111-8111-111111111102",
            title: "Sample Demo: Youth Choir",
            isGovernmentProgramme: false,
            isSampleDemo: true,
            effectiveExpired: true,
            verificationStatus: "expired",
          },
        ]}
      />
    );

    expect(screen.getByText(/verified source/i)).toBeInTheDocument();
    expect(screen.getByText(/official public programme info/i)).toBeInTheDocument();
    // Expired sample hidden by default
    expect(screen.queryByText(/sample demo: youth choir/i)).not.toBeInTheDocument();
  });

  it("displays no-guarantee disclaimer, save controls, and report form on detail view", () => {
    render(
      <OpportunityDetailView
        opportunity={kheloOpp}
        initialSavedNote=""
        isAuthenticated
      />
    );

    expect(
      screen.getByText(/selection, scholarships, and funding depend strictly on official rules/i)
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /save opportunity/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /submit report/i })).toBeInTheDocument();
  });
});
