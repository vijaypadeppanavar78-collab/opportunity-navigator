import { NextResponse } from "next/server";
import { assertAllowedRole } from "@/lib/auth/permissions";
import { requireApiSessionUser } from "@/lib/auth/session";
import { handleApiError } from "@/server/http/api-helpers";
import { getAdminOverviewData } from "@/server/services/admin-service";

export async function GET() {
  try {
    const sessionUser = await requireApiSessionUser();
    assertAllowedRole(sessionUser, ["admin"]);
    const overview = await getAdminOverviewData(sessionUser);
    return NextResponse.json(overview, { status: 200 });
  } catch (error) {
    return handleApiError(error, "GET /api/admin/overview");
  }
}
