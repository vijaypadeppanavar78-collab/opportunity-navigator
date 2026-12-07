import { NextResponse } from "next/server";
import { aiQuerySchema } from "@/features/ai/schemas";
import { requireApiSessionUser } from "@/lib/auth/session";
import { AppError } from "@/lib/errors/app-error";
import { askAiGuidance } from "@/server/ai/ai-gateway";
import {
  formatZodFieldErrors,
  handleApiError,
  parseJsonBody,
} from "@/server/http/api-helpers";

export async function POST(request: Request) {
  try {
    const sessionUser = await requireApiSessionUser();
    const raw = await parseJsonBody<unknown>(request);
    const parsed = aiQuerySchema.safeParse(raw);

    if (!parsed.success) {
      throw new AppError({
        code: "VALIDATION_ERROR",
        message: "Please enter a valid question (4–500 characters).",
        fieldErrors: formatZodFieldErrors(parsed.error),
      });
    }

    const result = await askAiGuidance(sessionUser, parsed.data);
    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    return handleApiError(error, "POST /api/ai/guidance");
  }
}
