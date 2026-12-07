import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentSessionUser } from "@/lib/auth/session";
import { AppError } from "@/lib/errors/app-error";
import { handleApiError } from "@/server/http/api-helpers";
import { getOpportunityDetail } from "@/server/services/opportunity-service";

const uuidSchema = z.string().uuid();

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    if (!uuidSchema.safeParse(id).success) {
      throw new AppError({ code: "VALIDATION_ERROR", message: "Invalid opportunity ID." });
    }

    const sessionUser = await getCurrentSessionUser();
    const result = await getOpportunityDetail(id, sessionUser);

    if (result.configured && !result.opportunity) {
      throw new AppError({ code: "NOT_FOUND", message: "Opportunity not found." });
    }

    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    return handleApiError(error, "GET /api/opportunities/[id]");
  }
}
