import { NextResponse } from "next/server";
import { assertAllowedRole } from "@/lib/auth/permissions";
import { requireApiSessionUser } from "@/lib/auth/session";
import { handleApiError } from "@/server/http/api-helpers";
import { expireStaleOpportunities } from "@/server/services/admin-service";

export async function POST() {
  try {
    const sessionUser = await requireApiSessionUser();
    assertAllowedRole(sessionUser, ["admin"]);
    const result = await expireStaleOpportunities(sessionUser);
    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    return handleApiError(error, "POST /api/admin/opportunities/expire-stale");
  }
}
