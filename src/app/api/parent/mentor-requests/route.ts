import { NextResponse } from "next/server";
import { assertAllowedRole } from "@/lib/auth/permissions";
import { requireApiSessionUser } from "@/lib/auth/session";
import { handleApiError } from "@/server/http/api-helpers";
import { listGuardianMentorRequests } from "@/server/services/mentor-service";

export async function GET() {
  try {
    const sessionUser = await requireApiSessionUser();
    assertAllowedRole(sessionUser, ["guardian", "admin"]);
    const requests = await listGuardianMentorRequests(sessionUser);
    return NextResponse.json({ requests }, { status: 200 });
  } catch (error) {
    return handleApiError(error, "GET /api/parent/mentor-requests");
  }
}
