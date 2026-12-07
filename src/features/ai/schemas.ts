import { z } from "zod";
import { GRADE_BANDS } from "@/features/pathways/schemas";

export const APPROVED_AI_MODELS = [
  "gemini-2.5-flash",
  "gemini-2.5-pro",
] as const;

export const AI_PROMPT_VERSION = "v1.0";

export const aiQuerySchema = z.object({
  question: z
    .string()
    .trim()
    .min(4, "Ask a question (at least 4 characters).")
    .max(500, "Please keep your question under 500 characters."),
  gradeBand: z.enum(GRADE_BANDS).optional(),
  interestSlug: z.string().trim().max(80).optional(),
});

export type AiQueryInput = z.infer<typeof aiQuerySchema>;

export const aiKillSwitchSchema = z.object({
  enabled: z.boolean(),
  reason: z.string().trim().min(3).max(200),
});

export type AiKillSwitchInput = z.infer<typeof aiKillSwitchSchema>;

export type AiSourceCitation = {
  type: "interest" | "roadmap" | "opportunity";
  title: string;
  href: string;
  lastVerifiedAt: string | null;
};

export type AiGuidanceResult = {
  isAiGenerated: true;
  promptVersion: string;
  modelId: string;
  answer: string;
  sources: AiSourceCitation[];
  limitationNote: string;
  safetyOutcome:
    | "allowed"
    | "blocked_input"
    | "blocked_output"
    | "crisis_redirect"
    | "unsupported_question";
};
