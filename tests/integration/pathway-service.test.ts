import { describe, expect, it, vi } from "vitest";
import { AppError } from "@/lib/errors/app-error";
import {
  getPathwayDetail,
  getStudentContinueLearning,
  listPathwaysDirectory,
  saveStepReflection,
  updateStudentGradeBand,
  upsertActivityProgress,
  type PathwaySupabaseLike,
} from "@/server/services/pathway-service";
import type { SessionUser } from "@/types/domain";

const studentUser: SessionUser = {
  id: "student-6",
  email: "student6@example.com",
  emailVerified: true,
  account: {
    id: "student-6",
    role: "student",
    displayName: "Kabir",
    status: "active",
    createdAt: "2026-11-25T00:00:00Z",
    updatedAt: "2026-11-25T00:00:00Z",
  },
};

function createPathwayMock() {
  const upsertSpy = vi.fn().mockReturnValue({
    select: () => ({
      single: async () => ({
        data: {
          grade_band: "middle_school",
          roadmap_step_id: "step-1",
          status: "completed",
          note: "Practiced 20 minutes of passing.",
          visibility: "private_to_student",
        },
        error: null,
      }),
    }),
  });

  const roadmaps = [
    {
      id: "rm-middle",
      interest_id: "int-football",
      grade_band: "middle_school",
      stage: "beginner",
      version: 1,
      title: "Football Skill Building (Grades 6–8)",
      what_this_path_involves: "Passing, ball control, and teamwork.",
      practice_routine: "3 sessions per week.",
      equipment_and_cost: "Training shoes and shin guards.",
      safety_note: "Consult a qualified coach or medical professional for soreness.",
      guardian_discussion_prompts: ["Check supervision before joining a local ground."],
      editor_name: "Editorial Team",
      source_reference: "Youth Football Guide",
      reviewed_at: "2026-11-25T00:00:00Z",
    },
  ];

  const steps = [
    {
      id: "step-1",
      roadmap_id: "rm-middle",
      step_order: 1,
      title: "Step 1: Warm-up & ball control",
      learning_goal: "Build balance and passing.",
      activity_description: "Practice short passes.",
      milestone_label: "First try completed",
      estimated_time: "25–35 mins",
    },
  ];

  const supabase = {
    from: (table: string) => ({
      select: () => ({
        eq: (_col: string, val: unknown) => {
          if (table === "student_profiles") {
            return {
              maybeSingle: async () => ({
                data: { grade_band: "middle_school" },
                error: null,
              }),
            };
          }
          if (table === "roadmaps") {
            return {
              eq: () => ({
                maybeSingle: async () => ({ data: roadmaps[0], error: null }),
                then: (resolve: (v: unknown) => void) =>
                  resolve({ data: roadmaps, error: null }),
              }),
              maybeSingle: async () => ({ data: roadmaps[0], error: null }),
              then: (resolve: (v: unknown) => void) =>
                resolve({ data: roadmaps, error: null }),
            };
          }
          if (table === "interests") {
            return {
              eq: () => ({
                maybeSingle: async () => ({
                  data: {
                    id: "int-football",
                    category_id: "cat-sports",
                    slug: "football",
                    name: "Football",
                    short_summary: "Team sport.",
                  },
                  error: null,
                }),
              }),
              then: (resolve: (v: unknown) => void) =>
                resolve({
                  data: [
                    {
                      id: "int-football",
                      category_id: "cat-sports",
                      slug: "football",
                      name: "Football",
                      short_summary: "Team sport.",
                    },
                  ],
                  error: null,
                }),
            };
          }
          if (table === "interest_categories") {
            return {
              maybeSingle: async () => ({
                data: { id: "cat-sports", name: "Sports & Athletics" },
                error: null,
              }),
              then: (resolve: (v: unknown) => void) =>
                resolve({
                  data: [{ id: "cat-sports", name: "Sports & Athletics" }],
                  error: null,
                }),
            };
          }
          if (table === "roadmap_steps") {
            return {
              order: async () => ({ data: steps, error: null }),
              maybeSingle: async () => ({
                data: val === "step-1" ? { id: "step-1", roadmap_id: "rm-middle" } : null,
                error: null,
              }),
              then: (resolve: (v: unknown) => void) =>
                resolve({ data: steps, error: null }),
            };
          }
          if (table === "roadmap_revisions") {
            return {
              order: async () => ({
                data: [
                  {
                    id: "rev-1",
                    roadmap_id: "rm-middle",
                    version: 1,
                    change_summary: "Initial release",
                    editor_name: "Editorial Team",
                    reviewed_at: "2026-11-25T00:00:00Z",
                  },
                ],
                error: null,
              }),
            };
          }
          if (table === "activity_progress") {
            return Promise.resolve({
              data: [{ roadmap_step_id: "step-1", status: "completed" }],
              error: null,
            });
          }
          if (table === "reflections") {
            return Promise.resolve({
              data: [
                {
                  roadmap_step_id: "step-1",
                  note: "Enjoyed passing drills.",
                  visibility: "private_to_student",
                },
              ],
              error: null,
            });
          }
          return Promise.resolve({ data: [], error: null });
        },
      }),
      upsert: upsertSpy,
    }),
  } as unknown as PathwaySupabaseLike;

  return { supabase, upsertSpy };
}

describe("pathway-service", () => {
  it("lists grade-band roadmaps with student progress counts", async () => {
    const { supabase } = createPathwayMock();
    const res = await listPathwaysDirectory(studentUser, {}, { supabase });

    expect(res.activeGradeBand).toBe("middle_school");
    expect(res.pathways).toHaveLength(1);
    expect(res.pathways[0]?.completedSteps).toBe(1);
  });

  it("loads pathway detail with safety note, guardian prompts, revisions, and private reflection", async () => {
    const { supabase } = createPathwayMock();
    const res = await getPathwayDetail("football", "middle_school", studentUser, {
      supabase,
    });

    expect(res.detail?.safetyNote).toContain("qualified coach");
    expect(res.detail?.guardianDiscussionPrompts).toHaveLength(1);
    expect(res.detail?.revisions).toHaveLength(1);
    expect(res.detail?.steps[0]?.reflectionVisibility).toBe("private_to_student");
  });

  it("scopes grade band, progress, and reflections strictly to sessionUser.id", async () => {
    const { supabase, upsertSpy } = createPathwayMock();

    await updateStudentGradeBand(
      studentUser,
      { gradeBand: "middle_school" },
      { supabase }
    );
    expect(upsertSpy).toHaveBeenCalledWith(
      expect.objectContaining({ account_id: "student-6", grade_band: "middle_school" }),
      expect.any(Object)
    );

    await upsertActivityProgress(
      studentUser,
      { roadmapStepId: "step-1", status: "completed" },
      { supabase }
    );
    expect(upsertSpy).toHaveBeenCalledWith(
      expect.objectContaining({ student_account_id: "student-6", status: "completed" }),
      expect.any(Object)
    );

    await saveStepReflection(
      studentUser,
      {
        roadmapStepId: "step-1",
        note: "Practiced 20 minutes of passing.",
        visibility: "private_to_student",
      },
      { supabase }
    );
    expect(upsertSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        student_account_id: "student-6",
        visibility: "private_to_student",
      }),
      expect.any(Object)
    );
  });

  it("rejects progress updates for unknown steps", async () => {
    const { supabase } = createPathwayMock();
    await expect(
      upsertActivityProgress(
        studentUser,
        { roadmapStepId: "missing-step", status: "completed" },
        { supabase }
      )
    ).rejects.toBeInstanceOf(AppError);
  });

  it("computes continueLearning summary for Dashboard", async () => {
    const { supabase } = createPathwayMock();
    const summary = await getStudentContinueLearning(studentUser, { supabase });

    expect(summary.completedActivitiesCount).toBe(1);
    expect(summary.continueLearning[0]?.interestSlug).toBe("football");
  });

  it("returns interestFound even when an interest has no reviewed roadmaps yet", async () => {
    const supabase = {
      from: (table: string) => ({
        select: () => ({
          eq: () => {
            if (table === "student_profiles") {
              return { maybeSingle: async () => ({ data: { grade_band: "middle_school" }, error: null }) };
            }
            if (table === "interests") {
              return {
                eq: () => ({
                  maybeSingle: async () => ({
                    data: {
                      id: "int-1",
                      category_id: "cat-1",
                      slug: "athletics",
                      name: "Athletics & Running",
                      short_summary: "Track and field",
                    },
                    error: null,
                  }),
                }),
              };
            }
            if (table === "interest_categories") {
              return { maybeSingle: async () => ({ data: { id: "cat-1", name: "Sports" }, error: null }) };
            }
            return Promise.resolve({ data: [], error: null });
          },
        }),
        upsert: () => ({
          select: () => ({ single: async () => ({ data: null, error: null }) }),
        }),
      }),
    } as unknown as PathwaySupabaseLike;

    const res = await getPathwayDetail("athletics", undefined, studentUser, { supabase });
    expect(res.interestFound).toEqual({ slug: "athletics", name: "Athletics & Running" });
    expect(res.detail).toBeNull();
  });
});
