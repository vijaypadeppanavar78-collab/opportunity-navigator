import { NextResponse } from "next/server";
import { resetPasswordSchema } from "@/features/auth/schemas";
import { AppError } from "@/lib/errors/app-error";
import {
  enforceAuthRateLimit,
  formatZodFieldErrors,
  handleApiError,
  parseJsonBody,
} from "@/server/http/api-helpers";
import { updatePasswordForSession } from "@/server/services/auth-service";

export async function POST(request: Request) {
  try {
    enforceAuthRateLimit(request, "reset-password", 5, 60_000);
    const raw = await parseJsonBody<unknown>(request);
    const parsed = resetPasswordSchema.safeParse(raw);

    if (!parsed.success) {
      throw new AppError({
        code: "VALIDATION_ERROR",
        message: "Please check your password fields.",
        fieldErrors: formatZodFieldErrors(parsed.error),
      });
    }

    await updatePasswordForSession(parsed.data);
    return NextResponse.json({ success: true }, { status: 200 });
  } catch (error) {
    return handleApiError(error, "POST /api/auth/reset-password");
  }
}
