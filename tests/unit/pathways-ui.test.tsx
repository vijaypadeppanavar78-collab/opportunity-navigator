import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { PathwaysDirectory } from "@/features/pathways/components/pathways-directory";
import { RoadmapDetailView } from "@/features/pathways/components/roadmap-detail-view";
import type { PathwayDetail } from "@/types/domain";

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: vi.fn(),
    refresh: vi.fn(),
  }),
}));

const sampleRoadmap: PathwayDetail = {
  id: "rm-1",
  interestId: "int-1",
  interestSlug: "football",
  interestName: "Football",
  categoryName: "Sports & Athletics",
  gradeBand: "middle_school",
  stage: "beginner",
  version: 1,
  title: "Football Skill Building (Grades 6–8)",
  whatThisPathInvolves: "Clean passing and teamwork.",
  practiceRoutine: "3 sessions per week.",
  equipmentAndCost: "Basic turf shoes and shin guards.",
  safetyNote: "Seek a qualified coach or medical professional for persistent soreness.",
  guardianDiscussionPrompts: ["Talk with a guardian about balancing schoolwork and practice."],
  editorName: "Editorial Team",
  sourceReference: "Youth Football Guide",
  reviewedAt: "2026-11-25T00:00:00Z",
  totalSteps: 1,
  completedSteps: 0,
  inProgressSteps: 0,
  steps: [
    {
      id: "step-1",
      stepOrder: 1,
      title: "Step 1: Try a low-pressure starter activity",
      learningGoal: "Build coordination safely.",
      activityDescription: "Practice gentle ball control for 20 minutes.",
      milestoneLabel: "First try completed",
      estimatedTime: "25–35 mins",
      progressStatus: "not_started",
      reflectionNote: "",
      reflectionVisibility: "private_to_student",
    },
  ],
  revisions: [
    {
      id: "rev-1",
      version: 1,
      changeSummary: "Initial reviewed release",
      editorName: "Editorial Team",
      reviewedAt: "2026-11-25T00:00:00Z",
    },
  ],
  relatedInterests: [],
};

describe("Pathways & Roadmap UI", () => {
  it("renders grade-band selector and distinguishes curated baseline from personal selection", () => {
    render(
      <PathwaysDirectory
        configured
        savedGradeBand={null}
        activeGradeBand="middle_school"
        pathways={[
          {
            id: "rm-1",
            interestId: "int-1",
            interestSlug: "football",
            interestName: "Football",
            categoryName: "Sports & Athletics",
            gradeBand: "middle_school",
            stage: "beginner",
            version: 1,
            title: "Football Skill Building (Grades 6–8)",
            whatThisPathInvolves: "Passing and teamwork.",
            equipmentAndCost: "Training shoes.",
            totalSteps: 3,
            completedSteps: 1,
            inProgressSteps: 0,
          },
        ]}
      />
    );

    expect(screen.getByLabelText(/choose your grade \/ age band/i)).toBeInTheDocument();
    expect(screen.getByText(/general baseline \(select your grade band\)/i)).toBeInTheDocument();
    expect(screen.getByText(/1\/3 steps done/i)).toBeInTheDocument();
  });

  it("renders safety disclaimer, guardian prompts, reflection privacy toggle, and revisions", () => {
    render(<RoadmapDetailView detail={sampleRoadmap} />);

    expect(screen.getByText(/never a test of talent or a guarantee/i)).toBeInTheDocument();
    expect(screen.getByText(/qualified coach or medical professional/i)).toBeInTheDocument();
    expect(
      screen.getByText(/talk with a guardian about balancing schoolwork/i)
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /mark complete/i })).toBeInTheDocument();
    expect(screen.getByDisplayValue("Private to me only")).toBeInTheDocument();
    expect(screen.getByText(/initial reviewed release/i)).toBeInTheDocument();
  });
});
