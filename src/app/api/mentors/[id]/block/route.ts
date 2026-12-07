import { NextResponse } from "next/server";
import { z } from "zod";
import { requireApiSessionUser } from "@/lib/auth/session";
import { AppError } from "@/lib/errors/app-error";
import { handleApiError, parseJsonBody } from "@/server/http/api-helpers";
import {
  blockMentorAccount,
  getVerifiedMentorDetail,
} from "@/server/services/mentor-service";

const uuidSchema = z.string().uuid();
const blockBodySchema = z.object({
  reason: z.string().trim().max(300).optional().default("User requested block"),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const sessionUser = await requireApiSessionUser();
    const { id } = await context.params;
    if (!uuidSchema.safeParse(id).success) {
      throw new AppError({ code: "VALIDATION_ERROR", message: "Invalid mentor ID." });
    }

    const detail = await getVerifiedMentorDetail(id, sessionUser);
    if (!detail.mentor) {
      throw new AppError({ code: "NOT_FOUND", message: "Mentor not found." });
    }

    const raw = await parseJsonBody<unknown>(request).catch(() => ({}));
    const parsed = blockBodySchema.safeParse(raw);
    const reason = parsed.success ? parsed.data.reason : "User requested block";

    await blockMentorAccount(sessionUser, detail.mentor.accountId, reason);
    return NextResponse.json({ success: true }, { status: 200 });
  } catch (error) {
    return handleApiError(error, "POST /api/mentors/[id]/block");
  }
}
