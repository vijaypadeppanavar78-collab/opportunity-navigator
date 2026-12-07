import { describe, expect, it, vi } from "vitest";
import { AppError } from "@/lib/errors/app-error";
import {
  createAdminInterest,
  followStudentInterest,
  getInterestDetailBySlug,
  listExploreCatalog,
  unfollowStudentInterest,
  updateFollowedInterest,
  type ExploreSupabaseLike,
} from "@/server/services/explore-service";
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
  account: { ...studentUser.account, id: "admin-1", role: "admin" },
};

function createExploreMock() {
  const categories = [
    {
      id: "cat-sports",
      slug: "sports",
      name: "Sports & Athletics",
      description: "Sports",
      sort_order: 1,
    },
    {
      id: "cat-gaming",
      slug: "gaming-industry",
      name: "Gaming Industry",
      description: "Games",
      sort_order: 2,
    },
  ];

  const interests = [
    {
      id: "int-football",
      category_id: "cat-sports",
      slug: "football",
      name: "Football",
      short_summary: "Team sport.",
      pathway_modes: ["recreational", "learning", "professional"],
      editor_name: "Editorial Team",
      source_reference: "Sports Guide",
      reviewed_at: "2026-11-25T00:00:00Z",
    },
    {
      id: "int-gamedev",
      category_id: "cat-gaming",
      slug: "game-design-development",
      name: "Game Design & Development",
      short_summary: "Creating games.",
      pathway_modes: ["recreational", "learning", "professional"],
      editor_name: "Editorial Team",
      source_reference: "Game Craft Guide",
      reviewed_at: "2026-11-25T00:00:00Z",
    },
  ];

  const upsertSpy = vi.fn().mockReturnValue({
    select: () => ({
      single: async () => ({
        data: {
          id: "fi-1",
          interest_id: "int-football",
          exploration_goal: "recreational",
          alerts_enabled: true,
          updated_at: "2026-11-25T00:00:00Z",
        },
        error: null,
      }),
    }),
  });

  const updateEqStudentSpy = vi.fn();
  const deleteEqStudentSpy = vi.fn();

  const supabase = {
    from: (table: string) => ({
      select: () => ({
        eq: (_col: string, val: unknown) => {
          if (table === "interest_categories") {
            return {
              order: async () => ({ data: categories, error: null }),
              maybeSingle: async () => ({
                data: categories.find((c) => c.id === val || c.slug === val) ?? null,
                error: null,
              }),
            };
          }
          if (table === "interests") {
            return {
              order: async () => ({ data: interests, error: null }),
              eq: () => ({
                maybeSingle: async () => ({
                  data: interests.find((i) => i.slug === val || i.id === val) ?? null,
                  error: null,
                }),
              }),
              then: (resolve: (v: unknown) => void) =>
                resolve({ data: interests, error: null }),
            };
          }
          if (table === "field_contents") {
            return {
              maybeSingle: async () => ({
                data: {
                  overview: "Overview text",
                  what_practitioners_do: ["Practice"],
                  skills_to_develop: ["Teamwork"],
                  challenges_and_realities: ["Rest matters"],
                  recreational_path: "Play for fun",
                  learning_path: "Join coaching",
                  professional_path: "Club or refereeing",
                  editor_name: "Editorial Team",
                  source_reference: "Sports Guide",
                  reviewed_at: "2026-11-25T00:00:00Z",
                },
                error: null,
              }),
            };
          }
          if (table === "interest_relationships") {
            return Promise.resolve({
              data: [
                {
                  related_interest_id: "int-gamedev",
                  relationship_reason: "Team strategy.",
                },
              ],
              error: null,
            });
          }
          if (table === "followed_interests") {
            return {
              eq: () => ({
                maybeSingle: async () => ({ data: null, error: null }),
              }),
              then: (resolve: (v: unknown) => void) =>
                resolve({
                  data: [
                    {
                      id: "fi-1",
                      interest_id: "int-football",
                      exploration_goal: "recreational",
                      alerts_enabled: true,
                      updated_at: "2026-11-25T00:00:00Z",
                    },
                  ],
                  error: null,
                }),
            };
          }
          return Promise.resolve({ data: [], error: null });
        },
      }),
      upsert: upsertSpy,
      insert: vi.fn().mockReturnValue({
        select: () => ({
          single: async () => ({ data: { id: "new-int", slug: "chess" }, error: null }),
        }),
      }),
      update: () => ({
        eq: (_c1: string, v1: unknown) => {
          updateEqStudentSpy(v1);
          return {
            eq: () => ({
              select: () => ({
                maybeSingle: async () => ({
                  data: {
                    id: "fi-1",
                    interest_id: "int-football",
                    exploration_goal: "learning",
                    alerts_enabled: false,
                    updated_at: "2026-11-25T00:00:00Z",
                  },
                  error: null,
                }),
              }),
            }),
          };
        },
      }),
      delete: () => ({
        eq: (_c1: string, v1: unknown) => {
          deleteEqStudentSpy(v1);
          return {
            eq: async () => ({ error: null }),
          };
        },
      }),
    }),
  } as unknown as ExploreSupabaseLike;

  return { supabase, upsertSpy, updateEqStudentSpy, deleteEqStudentSpy };
}

describe("explore-service", () => {
  it("filters catalog by search query and category", async () => {
    const { supabase } = createExploreMock();
    const res = await listExploreCatalog(
      { q: "game", category: "gaming-industry", mode: "" },
      studentUser,
      { supabase }
    );

    expect(res.configured).toBe(true);
    expect(res.interests).toHaveLength(1);
    expect(res.interests[0]?.slug).toBe("game-design-development");
  });

  it("returns field detail with separate pathways, review metadata, and related interests", async () => {
    const { supabase } = createExploreMock();
    const res = await getInterestDetailBySlug("football", studentUser, { supabase });

    expect(res.detail?.recreationalPath).toBe("Play for fun");
    expect(res.detail?.learningPath).toBe("Join coaching");
    expect(res.detail?.professionalPath).toBe("Club or refereeing");
    expect(res.detail?.editorName).toBe("Editorial Team");
    expect(res.detail?.relatedInterests[0]?.relationshipReason).toBe("Team strategy.");
  });

  it("scopes follow, update, and unfollow strictly to sessionUser.id", async () => {
    const { supabase, upsertSpy, updateEqStudentSpy, deleteEqStudentSpy } =
      createExploreMock();

    await followStudentInterest(
      studentUser,
      {
        interestId: "int-football",
        explorationGoal: "recreational",
        alertsEnabled: true,
      },
      { supabase }
    );
    expect(upsertSpy).toHaveBeenCalledWith(
      expect.objectContaining({ student_account_id: "student-1" }),
      expect.any(Object)
    );

    await updateFollowedInterest(
      studentUser,
      "int-football",
      { explorationGoal: "learning", alertsEnabled: false },
      { supabase }
    );
    expect(updateEqStudentSpy).toHaveBeenCalledWith("student-1");

    await unfollowStudentInterest(studentUser, "int-football", { supabase });
    expect(deleteEqStudentSpy).toHaveBeenCalledWith("student-1");
  });

  it("forbids non-admin users from adding taxonomy entries", async () => {
    const { supabase } = createExploreMock();
    await expect(
      createAdminInterest(
        studentUser,
        {
          categorySlug: "sports",
          slug: "chess",
          name: "Chess",
          shortSummary: "Strategy board game.",
          pathwayModes: ["recreational", "learning"],
          editorName: "Editor",
          sourceReference: "Guide",
          overview: "Strategic board game building patience and planning.",
          whatPractitionersDo: ["Study openings"],
          skillsToDevelop: ["Planning"],
          challengesAndRealities: ["Takes patience"],
          recreationalPath: "Play casual games with friends.",
          learningPath: "Join a school chess club.",
          professionalPath: "Tournament play or coaching.",
        },
        { supabase }
      )
    ).rejects.toBeInstanceOf(AppError);

    const created = await createAdminInterest(
      adminUser,
      {
        categorySlug: "sports",
        slug: "chess",
        name: "Chess",
        shortSummary: "Strategy board game.",
        pathwayModes: ["recreational", "learning"],
        editorName: "Editor",
        sourceReference: "Guide",
        overview: "Strategic board game building patience and planning.",
        whatPractitionersDo: ["Study openings"],
        skillsToDevelop: ["Planning"],
        challengesAndRealities: ["Takes patience"],
        recreationalPath: "Play casual games with friends.",
        learningPath: "Join a school chess club.",
        professionalPath: "Tournament play or coaching.",
      },
      { supabase }
    );
    expect(created.slug).toBe("chess");
  });
});
