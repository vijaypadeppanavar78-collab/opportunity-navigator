import { NextResponse } from "next/server";
import { aiKillSwitchSchema } from "@/features/ai/schemas";
import { assertAllowedRole } from "@/lib/auth/permissions";
import { requireApiSessionUser } from "@/lib/auth/session";
import { AppError } from "@/lib/errors/app-error";
import {
  getAiKillSwitchState,
  setAiKillSwitch,
} from "@/server/ai/ai-gateway";
import {
  formatZodFieldErrors,
  handleApiError,
  parseJsonBody,
} from "@/server/http/api-helpers";

export async function GET() {
  try {
    const sessionUser = await requireApiSessionUser();
    assertAllowedRole(sessionUser, ["admin"]);
    const state = await getAiKillSwitchState();
    return NextResponse.json(state, { status: 200 });
  } catch (error) {
    return handleApiError(error, "GET /api/admin/ai/kill-switch");
  }
}

export async function POST(request: Request) {
  try {
    const sessionUser = await requireApiSessionUser();
    assertAllowedRole(sessionUser, ["admin"]);

    const raw = await parseJsonBody<unknown>(request);
    const parsed = aiKillSwitchSchema.safeParse(raw);
    if (!parsed.success) {
      throw new AppError({
        code: "VALIDATION_ERROR",
        message: "Provide valid kill-switch settings.",
        fieldErrors: formatZodFieldErrors(parsed.error),
      });
    }

    const updated = await setAiKillSwitch(sessionUser, parsed.data);
    return NextResponse.json(updated, { status: 200 });
  } catch (error) {
    return handleApiError(error, "POST /api/admin/ai/kill-switch");
  }
}
