import { NextResponse } from "next/server";
import { signInSchema } from "@/features/auth/schemas";
import { AppError } from "@/lib/errors/app-error";
import {
  enforceAuthRateLimit,
  formatZodFieldErrors,
  handleApiError,
  parseJsonBody,
} from "@/server/http/api-helpers";
import { signInWithPassword } from "@/server/services/auth-service";

export async function POST(request: Request) {
  try {
    enforceAuthRateLimit(request, "signin", 10, 60_000);
    const raw = await parseJsonBody<unknown>(request);
    const parsed = signInSchema.safeParse(raw);

    if (!parsed.success) {
      throw new AppError({
        code: "VALIDATION_ERROR",
        message: "Please enter a valid username and password.",
        fieldErrors: formatZodFieldErrors(parsed.error),
      });
    }

    const result = await signInWithPassword(parsed.data);
    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    return handleApiError(error, "POST /api/auth/signin");
  }
}
