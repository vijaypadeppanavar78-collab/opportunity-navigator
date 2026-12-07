import { NextResponse } from "next/server";
import { z } from "zod";
import { guardianRequestDecisionSchema } from "@/features/mentors/schemas";
import { assertAllowedRole } from "@/lib/auth/permissions";
import { requireApiSessionUser } from "@/lib/auth/session";
import { AppError } from "@/lib/errors/app-error";
import {
  formatZodFieldErrors,
  handleApiError,
  parseJsonBody,
} from "@/server/http/api-helpers";
import { decideMentorRequestAsGuardian } from "@/server/services/mentor-service";

const uuidSchema = z.string().uuid();

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const sessionUser = await requireApiSessionUser();
    assertAllowedRole(sessionUser, ["guardian", "admin"]);

    const { id } = await context.params;
    if (!uuidSchema.safeParse(id).success) {
      throw new AppError({ code: "VALIDATION_ERROR", message: "Invalid request ID." });
    }

    const raw = await parseJsonBody<unknown>(request);
    const parsed = guardianRequestDecisionSchema.safeParse(raw);
    if (!parsed.success) {
      throw new AppError({
        code: "VALIDATION_ERROR",
        message: "Please provide a valid guardian decision.",
        fieldErrors: formatZodFieldErrors(parsed.error),
      });
    }

    const updated = await decideMentorRequestAsGuardian(
      sessionUser,
      id,
      parsed.data
    );
    return NextResponse.json({ request: updated }, { status: 200 });
  } catch (error) {
    return handleApiError(error, "PATCH /api/parent/mentor-requests/[id]");
  }
}
