import { NextResponse } from "next/server";
import { exploreFilterSchema } from "@/features/explore/schemas";
import { getCurrentSessionUser } from "@/lib/auth/session";
import { AppError } from "@/lib/errors/app-error";
import { formatZodFieldErrors, handleApiError } from "@/server/http/api-helpers";
import { listExploreCatalog } from "@/server/services/explore-service";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const parsed = exploreFilterSchema.safeParse({
      q: searchParams.get("q") ?? "",
      category: searchParams.get("category") ?? "",
      mode: searchParams.get("mode") ?? "",
    });

    if (!parsed.success) {
      throw new AppError({
        code: "VALIDATION_ERROR",
        message: "Invalid search filters.",
        fieldErrors: formatZodFieldErrors(parsed.error),
      });
    }

    const sessionUser = await getCurrentSessionUser();
    const result = await listExploreCatalog(parsed.data, sessionUser);
    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    return handleApiError(error, "GET /api/explore");
  }
}
