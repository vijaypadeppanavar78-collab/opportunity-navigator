import { NextResponse } from "next/server";
import { followInterestSchema } from "@/features/explore/schemas";
import { requireApiSessionUser } from "@/lib/auth/session";
import { AppError } from "@/lib/errors/app-error";
import {
  formatZodFieldErrors,
  handleApiError,
  parseJsonBody,
} from "@/server/http/api-helpers";
import {
  followStudentInterest,
  listFollowedInterests,
} from "@/server/services/explore-service";

export async function GET() {
  try {
    const sessionUser = await requireApiSessionUser();
    const interests = await listFollowedInterests(sessionUser);
    return NextResponse.json({ interests }, { status: 200 });
  } catch (error) {
    return handleApiError(error, "GET /api/student/interests");
  }
}

export async function POST(request: Request) {
  try {
    const sessionUser = await requireApiSessionUser();
    const raw = await parseJsonBody<unknown>(request);
    const parsed = followInterestSchema.safeParse(raw);

    if (!parsed.success) {
      throw new AppError({
        code: "VALIDATION_ERROR",
        message: "Please provide valid interest selection details.",
        fieldErrors: formatZodFieldErrors(parsed.error),
      });
    }

    const record = await followStudentInterest(sessionUser, parsed.data);
    return NextResponse.json({ record }, { status: 201 });
  } catch (error) {
    return handleApiError(error, "POST /api/student/interests");
  }
}
