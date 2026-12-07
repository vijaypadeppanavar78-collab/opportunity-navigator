import { AppError } from "@/lib/errors/app-error";
import { handleApiError } from "@/server/http/api-helpers";

export async function POST() {
  return handleApiError(
    new AppError({
      code: "VALIDATION_ERROR",
      message:
        "Email-based password reset is disabled. Sign in with your username and password, or create a new account.",
    }),
    "POST /api/auth/forgot-password"
  );
}
