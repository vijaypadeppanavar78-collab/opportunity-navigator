import { NextResponse } from "next/server";
import { opportunityFilterSchema } from "@/features/opportunities/schemas";
import { getCurrentSessionUser } from "@/lib/auth/session";
import { AppError } from "@/lib/errors/app-error";
import { formatZodFieldErrors, handleApiError } from "@/server/http/api-helpers";
import { listOpportunities } from "@/server/services/opportunity-service";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const parsed = opportunityFilterSchema.safeParse({
      q: searchParams.get("q") ?? "",
      interest: searchParams.get("interest") ?? "",
      mode: searchParams.get("mode") ?? "",
      costType: searchParams.get("costType") ?? "",
      gradeBand: searchParams.get("gradeBand") ?? "",
      includeExpired: searchParams.get("includeExpired") === "true",
    });

    if (!parsed.success) {
      throw new AppError({
        code: "VALIDATION_ERROR",
        message: "Invalid opportunity filters.",
        fieldErrors: formatZodFieldErrors(parsed.error),
      });
    }

    const sessionUser = await getCurrentSessionUser();
    const result = await listOpportunities(parsed.data, sessionUser);
    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    return handleApiError(error, "GET /api/opportunities");
  }
}
