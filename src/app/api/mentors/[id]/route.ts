import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentSessionUser } from "@/lib/auth/session";
import { AppError } from "@/lib/errors/app-error";
import { handleApiError } from "@/server/http/api-helpers";
import { getVerifiedMentorDetail } from "@/server/services/mentor-service";

const uuidSchema = z.string().uuid();

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    if (!uuidSchema.safeParse(id).success) {
      throw new AppError({ code: "VALIDATION_ERROR", message: "Invalid mentor ID." });
    }

    const sessionUser = await getCurrentSessionUser();
    const result = await getVerifiedMentorDetail(id, sessionUser);
    if (result.configured && !result.mentor) {
      throw new AppError({ code: "NOT_FOUND", message: "Mentor not found." });
    }

    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    return handleApiError(error, "GET /api/mentors/[id]");
  }
}
