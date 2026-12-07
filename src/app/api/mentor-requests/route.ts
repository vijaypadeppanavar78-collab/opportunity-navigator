import { NextResponse } from "next/server";
import { mentorRequestCreateSchema } from "@/features/mentors/schemas";
import { requireApiSessionUser } from "@/lib/auth/session";
import { AppError } from "@/lib/errors/app-error";
import {
  formatZodFieldErrors,
  handleApiError,
  parseJsonBody,
} from "@/server/http/api-helpers";
import { createMentorRequest } from "@/server/services/mentor-service";

export async function POST(request: Request) {
  try {
    const sessionUser = await requireApiSessionUser();
    const raw = await parseJsonBody<unknown>(request);
    const parsed = mentorRequestCreateSchema.safeParse(raw);
    if (!parsed.success) {
      throw new AppError({
        code: "VALIDATION_ERROR",
        message: "Please check your guidance request details.",
        fieldErrors: formatZodFieldErrors(parsed.error),
      });
    }

    const created = await createMentorRequest(sessionUser, parsed.data);
    return NextResponse.json({ request: created }, { status: 201 });
  } catch (error) {
    return handleApiError(error, "POST /api/mentor-requests");
  }
}
