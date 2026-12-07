import { NextResponse } from "next/server";
import { z } from "zod";
import { GRADE_BANDS } from "@/features/pathways/schemas";
import { requireApiSessionUser } from "@/lib/auth/session";
import { AppError } from "@/lib/errors/app-error";
import { handleApiError } from "@/server/http/api-helpers";
import { listPathwaysDirectory } from "@/server/services/pathway-service";

const querySchema = z.object({
  gradeBand: z.enum(GRADE_BANDS).optional(),
  interest: z.string().trim().max(80).optional(),
});

export async function GET(request: Request) {
  try {
    const sessionUser = await requireApiSessionUser();
    const { searchParams } = new URL(request.url);
    const parsed = querySchema.safeParse({
      gradeBand: searchParams.get("gradeBand") || undefined,
      interest: searchParams.get("interest") || undefined,
    });

    if (!parsed.success) {
      throw new AppError({
        code: "VALIDATION_ERROR",
        message: "Invalid pathway filters.",
      });
    }

    const result = await listPathwaysDirectory(sessionUser, {
      gradeBand: parsed.data.gradeBand,
      interestSlug: parsed.data.interest,
    });

    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    return handleApiError(error, "GET /api/pathways");
  }
}
