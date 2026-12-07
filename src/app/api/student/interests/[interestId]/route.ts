import { NextResponse } from "next/server";
import { z } from "zod";
import { updateFollowedInterestSchema } from "@/features/explore/schemas";
import { requireApiSessionUser } from "@/lib/auth/session";
import { AppError } from "@/lib/errors/app-error";
import {
  formatZodFieldErrors,
  handleApiError,
  parseJsonBody,
} from "@/server/http/api-helpers";
import {
  unfollowStudentInterest,
  updateFollowedInterest,
} from "@/server/services/explore-service";

const uuidParamSchema = z.string().uuid();

export async function PATCH(
  request: Request,
  context: { params: Promise<{ interestId: string }> }
) {
  try {
    const sessionUser = await requireApiSessionUser();
    const { interestId } = await context.params;
    if (!uuidParamSchema.safeParse(interestId).success) {
      throw new AppError({ code: "VALIDATION_ERROR", message: "Invalid interest ID." });
    }

    const raw = await parseJsonBody<unknown>(request);
    const parsed = updateFollowedInterestSchema.safeParse(raw);

    if (!parsed.success) {
      throw new AppError({
        code: "VALIDATION_ERROR",
        message: "Please provide valid interest preferences.",
        fieldErrors: formatZodFieldErrors(parsed.error),
      });
    }

    const record = await updateFollowedInterest(sessionUser, interestId, parsed.data);
    return NextResponse.json({ record }, { status: 200 });
  } catch (error) {
    return handleApiError(error, "PATCH /api/student/interests/[interestId]");
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ interestId: string }> }
) {
  try {
    const sessionUser = await requireApiSessionUser();
    const { interestId } = await context.params;
    if (!uuidParamSchema.safeParse(interestId).success) {
      throw new AppError({ code: "VALIDATION_ERROR", message: "Invalid interest ID." });
    }

    await unfollowStudentInterest(sessionUser, interestId);
    return NextResponse.json({ success: true }, { status: 200 });
  } catch (error) {
    return handleApiError(error, "DELETE /api/student/interests/[interestId]");
  }
}
