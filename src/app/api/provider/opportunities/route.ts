import { NextResponse } from "next/server";
import { submitOpportunitySchema } from "@/features/opportunities/schemas";
import { assertAllowedRole } from "@/lib/auth/permissions";
import { requireApiSessionUser } from "@/lib/auth/session";
import { AppError } from "@/lib/errors/app-error";
import {
  formatZodFieldErrors,
  handleApiError,
  parseJsonBody,
} from "@/server/http/api-helpers";
import { submitProviderOpportunity } from "@/server/services/opportunity-service";

export async function POST(request: Request) {
  try {
    const sessionUser = await requireApiSessionUser();
    assertAllowedRole(sessionUser, ["provider", "mentor", "admin"]);

    const raw = await parseJsonBody<unknown>(request);
    const parsed = submitOpportunitySchema.safeParse(raw);
    if (!parsed.success) {
      throw new AppError({
        code: "VALIDATION_ERROR",
        message: "Please check the opportunity submission fields.",
        fieldErrors: formatZodFieldErrors(parsed.error),
      });
    }

    const created = await submitProviderOpportunity(sessionUser, parsed.data);
    return NextResponse.json({ opportunity: created }, { status: 201 });
  } catch (error) {
    return handleApiError(error, "POST /api/provider/opportunities");
  }
}
