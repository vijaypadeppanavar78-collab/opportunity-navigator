import { NextResponse } from "next/server";
import { saveReflectionSchema } from "@/features/pathways/schemas";
import { requireApiSessionUser } from "@/lib/auth/session";
import { AppError } from "@/lib/errors/app-error";
import {
  formatZodFieldErrors,
  handleApiError,
  parseJsonBody,
} from "@/server/http/api-helpers";
import { saveStepReflection } from "@/server/services/pathway-service";

export async function POST(request: Request) {
  try {
    const sessionUser = await requireApiSessionUser();
    const raw = await parseJsonBody<unknown>(request);
    const parsed = saveReflectionSchema.safeParse(raw);

    if (!parsed.success) {
      throw new AppError({
        code: "VALIDATION_ERROR",
        message: "Check your reflection note and privacy setting.",
        fieldErrors: formatZodFieldErrors(parsed.error),
      });
    }

    const reflection = await saveStepReflection(sessionUser, parsed.data);
    return NextResponse.json({ reflection }, { status: 200 });
  } catch (error) {
    return handleApiError(error, "POST /api/roadmap-reflections");
  }
}
