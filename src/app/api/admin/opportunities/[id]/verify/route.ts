import { NextResponse } from "next/server";
import { z } from "zod";
import { verifyOpportunitySchema } from "@/features/opportunities/schemas";
import { assertAllowedRole } from "@/lib/auth/permissions";
import { requireApiSessionUser } from "@/lib/auth/session";
import { AppError } from "@/lib/errors/app-error";
import {
  formatZodFieldErrors,
  handleApiError,
  parseJsonBody,
} from "@/server/http/api-helpers";
import { reviewOpportunity } from "@/server/services/opportunity-service";

const uuidSchema = z.string().uuid();

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const sessionUser = await requireApiSessionUser();
    assertAllowedRole(sessionUser, ["admin"]);

    const { id } = await context.params;
    if (!uuidSchema.safeParse(id).success) {
      throw new AppError({ code: "VALIDATION_ERROR", message: "Invalid opportunity ID." });
    }

    const raw = await parseJsonBody<unknown>(request);
    const parsed = verifyOpportunitySchema.safeParse(raw);
    if (!parsed.success) {
      throw new AppError({
        code: "VALIDATION_ERROR",
        message: "Please check your verification review fields.",
        fieldErrors: formatZodFieldErrors(parsed.error),
      });
    }

    const result = await reviewOpportunity(sessionUser, id, parsed.data);
    return NextResponse.json({ result }, { status: 200 });
  } catch (error) {
    return handleApiError(error, "POST /api/admin/opportunities/[id]/verify");
  }
}
