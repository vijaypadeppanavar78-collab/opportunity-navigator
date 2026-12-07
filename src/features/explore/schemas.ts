import { z } from "zod";

export const PATHWAY_MODES = ["recreational", "learning", "professional"] as const;
export const EXPLORATION_GOALS = [
  "exploring",
  "recreational",
  "learning",
  "professional",
] as const;

export const exploreFilterSchema = z.object({
  q: z.string().trim().max(80).optional().default(""),
  category: z.string().trim().max(80).optional().default(""),
  mode: z.enum(["", ...PATHWAY_MODES]).optional().default(""),
});

export type ExploreFilterInput = z.infer<typeof exploreFilterSchema>;

export const followInterestSchema = z.object({
  interestId: z.string().uuid("Invalid interest identifier."),
  explorationGoal: z.enum(EXPLORATION_GOALS).default("exploring"),
  alertsEnabled: z.boolean().default(true),
});

export type FollowInterestInput = z.infer<typeof followInterestSchema>;

export const updateFollowedInterestSchema = z.object({
  explorationGoal: z.enum(EXPLORATION_GOALS),
  alertsEnabled: z.boolean(),
});

export type UpdateFollowedInterestInput = z.infer<typeof updateFollowedInterestSchema>;

export const createAdminInterestSchema = z.object({
  categorySlug: z.string().trim().min(2).max(80),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9-]+$/, "Slug must contain lowercase letters, numbers, and hyphens only.")
    .min(2)
    .max(80),
  name: z.string().trim().min(2).max(80),
  shortSummary: z.string().trim().min(10).max(240),
  pathwayModes: z.array(z.enum(PATHWAY_MODES)).min(1),
  editorName: z.string().trim().min(2).max(80),
  sourceReference: z.string().trim().min(3).max(200),
  overview: z.string().trim().min(20).max(1200),
  whatPractitionersDo: z.array(z.string().trim().min(3)).min(1),
  skillsToDevelop: z.array(z.string().trim().min(3)).min(1),
  challengesAndRealities: z.array(z.string().trim().min(3)).min(1),
  recreationalPath: z.string().trim().min(10).max(500),
  learningPath: z.string().trim().min(10).max(500),
  professionalPath: z.string().trim().min(10).max(500),
});

export type CreateAdminInterestInput = z.infer<typeof createAdminInterestSchema>;

export const EXPLORATION_GOAL_LABELS: Record<
  (typeof EXPLORATION_GOALS)[number],
  string
> = {
  exploring: "Just exploring",
  recreational: "Hobby / for fun",
  learning: "Learning & practicing",
  professional: "Future pathway option",
};

export const PATHWAY_MODE_LABELS: Record<(typeof PATHWAY_MODES)[number], string> = {
  recreational: "Hobby / Recreational",
  learning: "Learning & Practice",
  professional: "Future Career Option",
};
