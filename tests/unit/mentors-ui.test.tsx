import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { MentorDetailView } from "@/features/mentors/components/mentor-detail-view";
import { MentorsDirectory } from "@/features/mentors/components/mentors-directory";
import type { MentorPublicProfile } from "@/types/domain";

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: vi.fn(),
    refresh: vi.fn(),
  }),
}));

const sampleMentor: MentorPublicProfile = {
  id: "11111111-1111-4111-8111-111111111201",
  accountId: "mentor-acc-1",
  displayName: "Coach Dev",
  headline: "Youth Football Educator",
  bio: "Focuses on safe beginner routines and fair play.",
  skills: ["Football", "Fitness"],
  experienceSummary: "8 years coaching youth teams.",
  serviceFormat: "in_person",
  cityRegion: "Bengaluru",
  pricingType: "free",
  pricingSummary: "Free community mentoring",
  availabilitySummary: "Saturday mornings",
  responseExpectation: "Replies within 3 days",
  isSponsored: true,
  verificationStatus: "verified",
  verificationScope: "Identity & coaching certificate checked by staff",
  verifiedAt: "2026-11-25T00:00:00Z",
  moderationStatus: "active",
};

describe("Mentors UI", () => {
  it("discloses sponsored placements and verification scope in MentorsDirectory", () => {
    render(<MentorsDirectory configured mentors={[sampleMentor]} />);

    expect(screen.getByText("Verified mentor")).toBeInTheDocument();
    expect(screen.getByText(/sponsored placement/i)).toBeInTheDocument();
    expect(
      screen.getByText(/identity & coaching certificate checked by staff/i)
    ).toBeInTheDocument();
  });

  it("renders guardian-mediated request, report, and block controls on MentorDetailView", () => {
    render(<MentorDetailView mentor={sampleMentor} isAuthenticated />);

    expect(screen.getByText(/what verification means/i)).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /send to guardian for approval/i })
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /report profile/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /block mentor/i })).toBeInTheDocument();
  });
});
