import { NextResponse } from "next/server";
import { z } from "zod";
import { saveOpportunitySchema } from "@/features/opportunities/schemas";
import { requireApiSessionUser } from "@/lib/auth/session";
import { AppError } from "@/lib/errors/app-error";
import {
  formatZodFieldErrors,
  handleApiError,
  parseJsonBody,
} from "@/server/http/api-helpers";
import {
  saveOrUpdateOpportunity,
  unsaveOpportunity,
} from "@/server/services/opportunity-service";

const uuidSchema = z.string().uuid();

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const sessionUser = await requireApiSessionUser();
    const { id } = await context.params;
    if (!uuidSchema.safeParse(id).success) {
      throw new AppError({ code: "VALIDATION_ERROR", message: "Invalid opportunity ID." });
    }

    const raw = await parseJsonBody<unknown>(request);
    const parsed = saveOpportunitySchema.safeParse(raw);
    if (!parsed.success) {
      throw new AppError({
        code: "VALIDATION_ERROR",
        message: "Provide a valid application status.",
        fieldErrors: formatZodFieldErrors(parsed.error),
      });
    }

    const record = await saveOrUpdateOpportunity(sessionUser, id, parsed.data);
    return NextResponse.json({ record }, { status: 200 });
  } catch (error) {
    return handleApiError(error, "POST /api/opportunities/[id]/save");
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const sessionUser = await requireApiSessionUser();
    const { id } = await context.params;
    if (!uuidSchema.safeParse(id).success) {
      throw new AppError({ code: "VALIDATION_ERROR", message: "Invalid opportunity ID." });
    }

    await unsaveOpportunity(sessionUser, id);
    return NextResponse.json({ success: true }, { status: 200 });
  } catch (error) {
    return handleApiError(error, "DELETE /api/opportunities/[id]/save");
  }
}
