import { NextResponse } from "next/server";
import { getCurrentSessionUser } from "@/lib/auth/session";
import { AppError } from "@/lib/errors/app-error";
import { handleApiError } from "@/server/http/api-helpers";
import { getInterestDetailBySlug } from "@/server/services/explore-service";

export async function GET(
  _request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    const sessionUser = await getCurrentSessionUser();
    const result = await getInterestDetailBySlug(slug, sessionUser);

    if (result.configured && !result.detail) {
      throw new AppError({
        code: "NOT_FOUND",
        message: "Interest not found.",
      });
    }

    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    return handleApiError(error, "GET /api/explore/[slug]");
  }
}
