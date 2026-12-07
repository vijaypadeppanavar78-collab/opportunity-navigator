import { NextResponse } from "next/server";
import { requireApiSessionUser } from "@/lib/auth/session";
import { handleApiError } from "@/server/http/api-helpers";
import { exportOwnAccountData } from "@/server/services/privacy-service";

export async function GET() {
  try {
    const sessionUser = await requireApiSessionUser();
    const exportPayload = await exportOwnAccountData(sessionUser);

    return new NextResponse(JSON.stringify(exportPayload, null, 2), {
      status: 200,
      headers: {
        "Content-Type": "application/json",
        "Content-Disposition": 'attachment; filename="opportunity-navigator-export.json"',
      },
    });
  } catch (error) {
    return handleApiError(error, "GET /api/account/export");
  }
}
