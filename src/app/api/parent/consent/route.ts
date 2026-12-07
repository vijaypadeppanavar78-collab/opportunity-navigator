import { NextResponse } from "next/server";
import { consentUpdateSchema } from "@/features/mentors/schemas";
import { assertAllowedRole } from "@/lib/auth/permissions";
import { requireApiSessionUser } from "@/lib/auth/session";
import { AppError } from "@/lib/errors/app-error";
import {
  formatZodFieldErrors,
  handleApiError,
  parseJsonBody,
} from "@/server/http/api-helpers";
import { updateChildConsent } from "@/server/services/guardian-service";

export async function POST(request: Request) {
  try {
    const sessionUser = await requireApiSessionUser();
    assertAllowedRole(sessionUser, ["guardian", "admin"]);
    const raw = await parseJsonBody<unknown>(request);
    const parsed = consentUpdateSchema.safeParse(raw);
    if (!parsed.success) {
      throw new AppError({
        code: "VALIDATION_ERROR",
        message: "Provide valid consent details.",
        fieldErrors: formatZodFieldErrors(parsed.error),
      });
    }

    const result = await updateChildConsent(
      sessionUser,
      parsed.data.studentAccountId,
      parsed.data.grantConsent
    );
    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    return handleApiError(error, "POST /api/parent/consent");
  }
}
