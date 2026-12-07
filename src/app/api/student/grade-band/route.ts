import { NextResponse } from "next/server";
import { updateGradeBandSchema } from "@/features/pathways/schemas";
import { requireApiSessionUser } from "@/lib/auth/session";
import { AppError } from "@/lib/errors/app-error";
import {
  formatZodFieldErrors,
  handleApiError,
  parseJsonBody,
} from "@/server/http/api-helpers";
import { updateStudentGradeBand } from "@/server/services/pathway-service";

export async function PATCH(request: Request) {
  try {
    const sessionUser = await requireApiSessionUser();
    const raw = await parseJsonBody<unknown>(request);
    const parsed = updateGradeBandSchema.safeParse(raw);

    if (!parsed.success) {
      throw new AppError({
        code: "VALIDATION_ERROR",
        message: "Select a valid grade band.",
        fieldErrors: formatZodFieldErrors(parsed.error),
      });
    }

    const gradeBand = await updateStudentGradeBand(sessionUser, parsed.data);
    return NextResponse.json({ gradeBand }, { status: 200 });
  } catch (error) {
    return handleApiError(error, "PATCH /api/student/grade-band");
  }
}
