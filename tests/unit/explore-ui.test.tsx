import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ExploreBrowser } from "@/features/explore/components/explore-browser";
import { InterestDetailView } from "@/features/explore/components/interest-detail-view";
import type { InterestDetail } from "@/types/domain";

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: vi.fn(),
    refresh: vi.fn(),
  }),
}));

const sampleDetail: InterestDetail = {
  id: "int-1",
  categoryId: "cat-1",
  categorySlug: "music",
  categoryName: "Music & Singing",
  slug: "singing",
  name: "Singing & Vocal Music",
  shortSummary: "Exploring melody and voice.",
  pathwayModes: ["recreational", "learning", "professional"],
  editorName: "Editorial Team",
  sourceReference: "Music Education Notes",
  reviewedAt: "2026-11-25T00:00:00Z",
  isFollowed: false,
  overview: "Singing explores melody and rhythm.",
  whatPractitionersDo: ["Warm up gently"],
  skillsToDevelop: ["Breath control"],
  challengesAndRealities: ["Voices change naturally"],
  recreationalPath: "Sing for joy at home or with friends.",
  learningPath: "Take beginner vocal lessons.",
  professionalPath: "Performance, teaching, or audio production.",
  relatedInterests: [],
  followedRecord: null,
};

describe("Explore UI", () => {
  it("filters interests by search query and category in ExploreBrowser", () => {
    render(
      <ExploreBrowser
        configured
        categories={[
          { id: "c1", slug: "sports", name: "Sports", description: "", sortOrder: 1 },
          { id: "c2", slug: "music", name: "Music", description: "", sortOrder: 2 },
        ]}
        interests={[
          {
            id: "i1",
            categoryId: "c1",
            categorySlug: "sports",
            categoryName: "Sports",
            slug: "football",
            name: "Football",
            shortSummary: "Team sport.",
            pathwayModes: ["recreational", "learning"],
            editorName: "Editor",
            sourceReference: "Source",
            reviewedAt: "2026-11-25T00:00:00Z",
            isFollowed: false,
          },
          {
            id: "i2",
            categoryId: "c2",
            categorySlug: "music",
            categoryName: "Music",
            slug: "singing",
            name: "Singing",
            shortSummary: "Vocal music.",
            pathwayModes: ["recreational", "learning", "professional"],
            editorName: "Editor",
            sourceReference: "Source",
            reviewedAt: "2026-11-25T00:00:00Z",
            isFollowed: true,
          },
        ]}
      />
    );

    expect(screen.getByText("Football")).toBeInTheDocument();
    expect(screen.getByText("Singing")).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/search fields or keywords/i), {
      target: { value: "sing" },
    });

    expect(screen.queryByText("Football")).not.toBeInTheDocument();
    expect(screen.getByText("Singing")).toBeInTheDocument();
  });

  it("renders separate recreational, learning, and professional paths and review metadata", () => {
    render(<InterestDetailView detail={sampleDetail} isAuthenticated={false} />);

    expect(screen.getByText(/not every hobby has to become a career/i)).toBeInTheDocument();
    expect(screen.getByText("Sing for joy at home or with friends.")).toBeInTheDocument();
    expect(screen.getByText("Take beginner vocal lessons.")).toBeInTheDocument();
    expect(screen.getByText("Performance, teaching, or audio production.")).toBeInTheDocument();
    expect(screen.getByText(/editorial team/i)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /sign in to follow/i })).toBeInTheDocument();
  });
});
