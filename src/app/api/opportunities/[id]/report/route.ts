import { NextResponse } from "next/server";
import { z } from "zod";
import { reportOpportunitySchema } from "@/features/opportunities/schemas";
import { requireApiSessionUser } from "@/lib/auth/session";
import { AppError } from "@/lib/errors/app-error";
import {
  formatZodFieldErrors,
  handleApiError,
  parseJsonBody,
} from "@/server/http/api-helpers";
import { reportOpportunity } from "@/server/services/opportunity-service";

const uuidSchema = z.string().uuid();

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const sessionUser = await requireApiSessionUser();
    const { id } = await context.params;
    if (!uuidSchema.safeParse(id).success) {
      throw new AppError({ code: "VALIDATION_ERROR", message: "Invalid opportunity ID." });
    }

    const raw = await parseJsonBody<unknown>(request);
    const parsed = reportOpportunitySchema.safeParse(raw);
    if (!parsed.success) {
      throw new AppError({
        code: "VALIDATION_ERROR",
        message: "Please review your report details.",
        fieldErrors: formatZodFieldErrors(parsed.error),
      });
    }

    await reportOpportunity(sessionUser, id, parsed.data);
    return NextResponse.json(
      { message: "Thank you. Your report has been recorded for review." },
      { status: 201 }
    );
  } catch (error) {
    return handleApiError(error, "POST /api/opportunities/[id]/report");
  }
}
