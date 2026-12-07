import { NextResponse } from "next/server";
import { getCurrentSessionUser } from "@/lib/auth/session";
import { handleApiError } from "@/server/http/api-helpers";
import { listVerifiedMentors } from "@/server/services/mentor-service";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const sessionUser = await getCurrentSessionUser();
    const result = await listVerifiedMentors(
      {
        q: searchParams.get("q") ?? "",
        format: searchParams.get("format") ?? "",
        pricing: searchParams.get("pricing") ?? "",
      },
      sessionUser
    );
    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    return handleApiError(error, "GET /api/mentors");
  }
}
