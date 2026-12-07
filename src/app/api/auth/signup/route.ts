import { NextResponse } from "next/server";
import { signUpSchema } from "@/features/auth/schemas";
import { AppError } from "@/lib/errors/app-error";
import {
  enforceAuthRateLimit,
  formatZodFieldErrors,
  handleApiError,
  parseJsonBody,
} from "@/server/http/api-helpers";
import { signUpWithPassword } from "@/server/services/auth-service";

export async function POST(request: Request) {
  try {
    enforceAuthRateLimit(request, "signup", 8, 60_000);
    const raw = await parseJsonBody<unknown>(request);
    const parsed = signUpSchema.safeParse(raw);

    if (!parsed.success) {
      throw new AppError({
        code: "VALIDATION_ERROR",
        message: "Please fix the highlighted fields.",
        fieldErrors: formatZodFieldErrors(parsed.error),
      });
    }

    const result = await signUpWithPassword(parsed.data);
    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    return handleApiError(error, "POST /api/auth/signup");
  }
}
