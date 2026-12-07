import { NextResponse } from "next/server";
import { requireApiSessionUser } from "@/lib/auth/session";
import { handleApiError } from "@/server/http/api-helpers";
import { getStudentDashboardData } from "@/server/services/dashboard-service";

export async function GET() {
  try {
    const sessionUser = await requireApiSessionUser();
    const data = await getStudentDashboardData(sessionUser);
    return NextResponse.json(data, { status: 200 });
  } catch (error) {
    return handleApiError(error, "GET /api/dashboard");
  }
}
