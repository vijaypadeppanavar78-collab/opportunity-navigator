import { NextResponse } from "next/server";
import { linkChildSchema } from "@/features/mentors/schemas";
import { assertAllowedRole } from "@/lib/auth/permissions";
import { requireApiSessionUser } from "@/lib/auth/session";
import { AppError } from "@/lib/errors/app-error";
import {
  formatZodFieldErrors,
  handleApiError,
  parseJsonBody,
} from "@/server/http/api-helpers";
import {
  linkChildByEmail,
  listLinkedChildren,
} from "@/server/services/guardian-service";

export async function GET() {
  try {
    const sessionUser = await requireApiSessionUser();
    assertAllowedRole(sessionUser, ["guardian", "admin"]);
    const children = await listLinkedChildren(sessionUser);
    return NextResponse.json({ children }, { status: 200 });
  } catch (error) {
    return handleApiError(error, "GET /api/parent/children");
  }
}

export async function POST(request: Request) {
  try {
    const sessionUser = await requireApiSessionUser();
    assertAllowedRole(sessionUser, ["guardian", "admin"]);
    const raw = await parseJsonBody<unknown>(request);
    const parsed = linkChildSchema.safeParse(raw);
    if (!parsed.success) {
      throw new AppError({
        code: "VALIDATION_ERROR",
        message: "Please check the child link fields.",
        fieldErrors: formatZodFieldErrors(parsed.error),
      });
    }

    const linked = await linkChildByEmail(sessionUser, parsed.data);
    return NextResponse.json({ linked }, { status: 201 });
  } catch (error) {
    return handleApiError(error, "POST /api/parent/children");
  }
}
