import { z } from "zod";

export const GRADE_BANDS = [
  "early_primary",
  "middle_school",
  "high_school",
] as const;

export const ACTIVITY_STATUSES = [
  "not_started",
  "in_progress",
  "completed",
] as const;

export const REFLECTION_VISIBILITIES = [
  "private_to_student",
  "shared_with_guardian",
] as const;

export const updateGradeBandSchema = z.object({
  gradeBand: z.enum(GRADE_BANDS),
});

export type UpdateGradeBandInput = z.infer<typeof updateGradeBandSchema>;

export const updateActivityProgressSchema = z.object({
  roadmapStepId: z.string().uuid("Invalid roadmap step identifier."),
  status: z.enum(ACTIVITY_STATUSES),
});

export type UpdateActivityProgressInput = z.infer<typeof updateActivityProgressSchema>;

export const saveReflectionSchema = z.object({
  roadmapStepId: z.string().uuid("Invalid roadmap step identifier."),
  note: z
    .string()
    .trim()
    .min(1, "Write a short reflection before saving.")
    .max(800, "Reflection must be 800 characters or fewer."),
  visibility: z.enum(REFLECTION_VISIBILITIES).default("private_to_student"),
});

export type SaveReflectionInput = z.infer<typeof saveReflectionSchema>;

export const GRADE_BAND_LABELS: Record<(typeof GRADE_BANDS)[number], string> = {
  early_primary: "Grades 1–5 (Ages ~6–10)",
  middle_school: "Grades 6–8 (Ages ~11–13)",
  high_school: "Grades 9–12 (Ages ~14–18)",
};

export const ACTIVITY_STATUS_LABELS: Record<(typeof ACTIVITY_STATUSES)[number], string> = {
  not_started: "Not started",
  in_progress: "In progress",
  completed: "Completed",
};
