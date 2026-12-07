import { NextResponse } from "next/server";
import { deletionRequestSchema } from "@/features/auth/schemas";
import { requireApiSessionUser } from "@/lib/auth/session";
import { AppError } from "@/lib/errors/app-error";
import {
  formatZodFieldErrors,
  handleApiError,
  parseJsonBody,
} from "@/server/http/api-helpers";
import { requestAccountDeletion } from "@/server/services/auth-service";

export async function POST(request: Request) {
  try {
    const sessionUser = await requireApiSessionUser();
    const raw = await parseJsonBody<unknown>(request);
    const parsed = deletionRequestSchema.safeParse(raw);

    if (!parsed.success) {
      throw new AppError({
        code: "VALIDATION_ERROR",
        message: 'Type "DELETE" to confirm your deletion request.',
        fieldErrors: formatZodFieldErrors(parsed.error),
      });
    }

    await requestAccountDeletion(sessionUser);
    return NextResponse.json(
      {
        message:
          "Your account deletion request has been recorded and you have been signed out.",
      },
      { status: 200 }
    );
  } catch (error) {
    return handleApiError(error, "POST /api/auth/deletion-request");
  }
}
