import { NextResponse } from "next/server";
import { assertAllowedRole } from "@/lib/auth/permissions";
import { requireApiSessionUser } from "@/lib/auth/session";
import { handleApiError } from "@/server/http/api-helpers";
import { listMentorApprovedRequests } from "@/server/services/mentor-service";

export async function GET() {
  try {
    const sessionUser = await requireApiSessionUser();
    assertAllowedRole(sessionUser, ["mentor", "provider", "admin"]);
    const requests = await listMentorApprovedRequests(sessionUser);
    return NextResponse.json({ requests }, { status: 200 });
  } catch (error) {
    return handleApiError(error, "GET /api/mentor/requests");
  }
}
