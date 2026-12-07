import { z } from "zod";
import { OPPORTUNITY_MODES } from "@/features/opportunities/schemas";

export const MENTOR_PRICING_TYPES = ["free", "paid", "sliding_scale"] as const;

export const mentorApplicationSchema = z.object({
  displayName: z.string().trim().min(2).max(80),
  headline: z.string().trim().min(4).max(140),
  bio: z.string().trim().min(20).max(1500),
  skills: z.array(z.string().trim().min(2).max(50)).min(1).max(12),
  experienceSummary: z.string().trim().min(10).max(600),
  serviceFormat: z.enum(OPPORTUNITY_MODES),
  cityRegion: z.string().trim().min(2).max(120),
  pricingType: z.enum(MENTOR_PRICING_TYPES),
  pricingSummary: z.string().trim().min(3).max(200),
  availabilitySummary: z.string().trim().min(3).max(200),
  responseExpectation: z.string().trim().min(3).max(140),
  credentialTitle: z.string().trim().min(2).max(140).optional().or(z.literal("")),
  credentialIssuer: z.string().trim().min(2).max(140).optional().or(z.literal("")),
});

export type MentorApplicationInput = z.infer<typeof mentorApplicationSchema>;

export const mentorRequestCreateSchema = z.object({
  mentorProfileId: z.string().uuid("Invalid mentor identifier."),
  topic: z
    .string()
    .trim()
    .min(4, "Enter a short topic (at least 4 characters).")
    .max(120),
  studentMessage: z
    .string()
    .trim()
    .min(10, "Describe what guidance you would like (at least 10 characters).")
    .max(600),
});

export type MentorRequestCreateInput = z.infer<typeof mentorRequestCreateSchema>;

export const guardianRequestDecisionSchema = z.object({
  decision: z.enum(["approve", "decline", "request_info"]),
  guardianNote: z.string().trim().max(400).optional().default(""),
});

export type GuardianRequestDecisionInput = z.infer<typeof guardianRequestDecisionSchema>;

export const mentorResponseSchema = z.object({
  decision: z.enum(["respond", "decline", "close"]),
  mentorResponseNote: z
    .string()
    .trim()
    .min(10, "Provide a helpful, supervised response note (min 10 chars).")
    .max(600),
});

export type MentorResponseInput = z.infer<typeof mentorResponseSchema>;

export const linkChildSchema = z.object({
  studentEmail: z
    .string()
    .trim()
    .toLowerCase()
    .min(3, "Enter the student username.")
    .max(80, "Identifier is too long."),
  relationship: z.string().trim().min(2).max(40).default("parent_guardian"),
  grantConsent: z.boolean().default(true),
});

export type LinkChildInput = z.infer<typeof linkChildSchema>;

export const consentUpdateSchema = z.object({
  studentAccountId: z.string().uuid(),
  grantConsent: z.boolean(),
});

export const verifyMentorSchema = z.object({
  verificationStatus: z.enum(["verified", "needs_info", "rejected"]),
  moderationStatus: z.enum(["active", "suspended"]).default("active"),
  verificationScope: z
    .string()
    .trim()
    .min(8, "Describe clearly what was checked during verification.")
    .max(240),
});

export type VerifyMentorInput = z.infer<typeof verifyMentorSchema>;

export const moderateReportSchema = z.object({
  status: z.enum(["under_review", "resolved", "dismissed"]),
  suspendTargetMentor: z.boolean().default(false),
  resolutionNote: z.string().trim().min(5).max(400),
});

export type ModerateReportInput = z.infer<typeof moderateReportSchema>;

export const MENTOR_REQUEST_STATUS_LABELS: Record<string, string> = {
  pending_guardian_approval: "Waiting for guardian approval",
  needs_student_info: "Guardian asked for more info",
  guardian_declined: "Declined by guardian",
  guardian_approved: "Approved by guardian (awaiting mentor)",
  mentor_responded: "Mentor responded (guardian-visible)",
  mentor_declined: "Declined by mentor",
  closed: "Closed",
};

export const PRICING_TYPE_LABELS: Record<(typeof MENTOR_PRICING_TYPES)[number], string> = {
  free: "Free guidance",
  paid: "Paid service",
  sliding_scale: "Sliding scale / fee waiver available",
};
