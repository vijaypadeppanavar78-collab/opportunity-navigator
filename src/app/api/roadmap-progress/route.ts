import { NextResponse } from "next/server";
import { updateActivityProgressSchema } from "@/features/pathways/schemas";
import { requireApiSessionUser } from "@/lib/auth/session";
import { AppError } from "@/lib/errors/app-error";
import {
  formatZodFieldErrors,
  handleApiError,
  parseJsonBody,
} from "@/server/http/api-helpers";
import { upsertActivityProgress } from "@/server/services/pathway-service";

export async function POST(request: Request) {
  try {
    const sessionUser = await requireApiSessionUser();
    const raw = await parseJsonBody<unknown>(request);
    const parsed = updateActivityProgressSchema.safeParse(raw);

    if (!parsed.success) {
      throw new AppError({
        code: "VALIDATION_ERROR",
        message: "Provide a valid roadmap step and progress status.",
        fieldErrors: formatZodFieldErrors(parsed.error),
      });
    }

    const progress = await upsertActivityProgress(sessionUser, parsed.data);
    return NextResponse.json({ progress }, { status: 200 });
  } catch (error) {
    return handleApiError(error, "POST /api/roadmap-progress");
  }
}
