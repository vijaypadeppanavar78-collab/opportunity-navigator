import { z } from "zod";

export const escalateReportSchema = z.object({
  assignedOwner: z
    .string()
    .trim()
    .min(2, "Assign a named moderation owner.")
    .max(80),
  escalationNote: z
    .string()
    .trim()
    .min(5, "Include a brief escalation reason.")
    .max(400),
});

export type EscalateReportInput = z.infer<typeof escalateReportSchema>;
