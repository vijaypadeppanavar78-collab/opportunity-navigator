import { NextResponse } from "next/server";
import { createAdminInterestSchema } from "@/features/explore/schemas";
import { assertAllowedRole } from "@/lib/auth/permissions";
import { requireApiSessionUser } from "@/lib/auth/session";
import { AppError } from "@/lib/errors/app-error";
import {
  formatZodFieldErrors,
  handleApiError,
  parseJsonBody,
} from "@/server/http/api-helpers";
import { createAdminInterest } from "@/server/services/explore-service";

export async function POST(request: Request) {
  try {
    const sessionUser = await requireApiSessionUser();
    assertAllowedRole(sessionUser, ["admin"]);

    const raw = await parseJsonBody<unknown>(request);
    const parsed = createAdminInterestSchema.safeParse(raw);

    if (!parsed.success) {
      throw new AppError({
        code: "VALIDATION_ERROR",
        message: "Please check the interest taxonomy fields.",
        fieldErrors: formatZodFieldErrors(parsed.error),
      });
    }

    const created = await createAdminInterest(sessionUser, parsed.data);
    return NextResponse.json({ interest: created }, { status: 201 });
  } catch (error) {
    return handleApiError(error, "POST /api/admin/interests");
  }
}
