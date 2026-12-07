import { z } from "zod";
import { GRADE_BANDS } from "@/features/pathways/schemas";

export const OPPORTUNITY_MODES = ["online", "in_person", "hybrid"] as const;
export const OPPORTUNITY_COST_TYPES = [
  "free",
  "paid",
  "scholarship_available",
  "unknown",
] as const;
export const SAVED_APPLICATION_STATUSES = [
  "saved",
  "planning",
  "applied",
  "completed",
  "archived",
] as const;
export const REPORT_REASON_CATEGORIES = [
  "inaccurate_info",
  "expired_listing",
  "unsafe_claim",
  "suspicious_contact",
  "other",
] as const;
export const ADMIN_VERIFICATION_DECISIONS = [
  "verified",
  "needs_update",
  "expired",
  "rejected",
] as const;

export const opportunityFilterSchema = z.object({
  q: z.string().trim().max(80).optional().default(""),
  interest: z.string().trim().max(80).optional().default(""),
  mode: z.enum(["", ...OPPORTUNITY_MODES]).optional().default(""),
  costType: z.enum(["", ...OPPORTUNITY_COST_TYPES]).optional().default(""),
  gradeBand: z.enum(["", ...GRADE_BANDS]).optional().default(""),
  includeExpired: z.boolean().optional().default(false),
});

export type OpportunityFilterInput = z.infer<typeof opportunityFilterSchema>;

export const saveOpportunitySchema = z.object({
  applicationStatus: z.enum(SAVED_APPLICATION_STATUSES).default("saved"),
  notes: z.string().trim().max(400).optional().default(""),
});

export type SaveOpportunityInput = z.infer<typeof saveOpportunitySchema>;

export const submitOpportunitySchema = z.object({
  interestId: z.string().uuid().optional(),
  title: z.string().trim().min(4).max(140),
  organizerName: z.string().trim().min(2).max(120),
  description: z.string().trim().min(20).max(1500),
  mode: z.enum(OPPORTUNITY_MODES),
  cityRegion: z.string().trim().min(2).max(120),
  ageMin: z.number().int().min(4).max(25).optional(),
  ageMax: z.number().int().min(4).max(25).optional(),
  gradeBands: z.array(z.enum(GRADE_BANDS)).min(1),
  costType: z.enum(OPPORTUNITY_COST_TYPES),
  costSummary: z.string().trim().min(3).max(300),
  eligibilitySummary: z.string().trim().min(3).max(400),
  applicationUrl: z.string().url().optional().or(z.literal("")),
  sourceUrl: z.string().url("Provide a valid official or credible source URL."),
  sourceLabel: z.string().trim().min(2).max(120),
  isGovernmentProgramme: z.boolean().default(false),
  deadlineAt: z.string().datetime().optional(),
});

export type SubmitOpportunityInput = z.infer<typeof submitOpportunitySchema>;

export const verifyOpportunitySchema = z.object({
  decision: z.enum(ADMIN_VERIFICATION_DECISIONS),
  evidenceNote: z
    .string()
    .trim()
    .min(5, "Include a brief verification or review note.")
    .max(500),
  nextReviewAt: z.string().datetime().optional(),
});

export type VerifyOpportunityInput = z.infer<typeof verifyOpportunitySchema>;

export const reportOpportunitySchema = z.object({
  reasonCategory: z.enum(REPORT_REASON_CATEGORIES),
  details: z
    .string()
    .trim()
    .min(10, "Please describe what looks inaccurate or concerning (min 10 chars).")
    .max(600),
});

export type ReportOpportunityInput = z.infer<typeof reportOpportunitySchema>;

export const MODE_LABELS: Record<(typeof OPPORTUNITY_MODES)[number], string> = {
  online: "Online",
  in_person: "In-person",
  hybrid: "Hybrid",
};

export const COST_TYPE_LABELS: Record<(typeof OPPORTUNITY_COST_TYPES)[number], string> = {
  free: "Free",
  paid: "Paid / Fee applies",
  scholarship_available: "Scholarship / Fee waiver option",
  unknown: "Check official source",
};

export const SAVED_STATUS_LABELS: Record<
  (typeof SAVED_APPLICATION_STATUSES)[number],
  string
> = {
  saved: "Saved",
  planning: "Planning to apply",
  applied: "Applied",
  completed: "Completed / Attended",
  archived: "Archived",
};

export const REPORT_REASON_LABELS: Record<
  (typeof REPORT_REASON_CATEGORIES)[number],
  string
> = {
  inaccurate_info: "Inaccurate eligibility, fee, or date",
  expired_listing: "Listing has expired or closed",
  unsafe_claim: "Unsafe claim or false guarantee",
  suspicious_contact: "Suspicious contact or link",
  other: "Other concern",
};
