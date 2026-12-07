import { NextResponse } from "next/server";
import { mentorApplicationSchema } from "@/features/mentors/schemas";
import { assertAllowedRole } from "@/lib/auth/permissions";
import { requireApiSessionUser } from "@/lib/auth/session";
import { AppError } from "@/lib/errors/app-error";
import {
  formatZodFieldErrors,
  handleApiError,
  parseJsonBody,
} from "@/server/http/api-helpers";
import {
  getMyMentorProfile,
  submitMentorApplication,
} from "@/server/services/mentor-service";

export async function GET() {
  try {
    const sessionUser = await requireApiSessionUser();
    assertAllowedRole(sessionUser, ["mentor", "provider", "admin"]);
    const profile = await getMyMentorProfile(sessionUser);
    return NextResponse.json({ profile }, { status: 200 });
  } catch (error) {
    return handleApiError(error, "GET /api/mentor/profile");
  }
}

export async function POST(request: Request) {
  try {
    const sessionUser = await requireApiSessionUser();
    assertAllowedRole(sessionUser, ["mentor", "provider", "admin"]);
    const raw = await parseJsonBody<unknown>(request);
    const parsed = mentorApplicationSchema.safeParse(raw);
    if (!parsed.success) {
      throw new AppError({
        code: "VALIDATION_ERROR",
        message: "Please check your mentor profile fields.",
        fieldErrors: formatZodFieldErrors(parsed.error),
      });
    }

    const profile = await submitMentorApplication(sessionUser, parsed.data);
    return NextResponse.json({ profile }, { status: 200 });
  } catch (error) {
    return handleApiError(error, "POST /api/mentor/profile");
  }
}
