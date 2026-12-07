import { NextResponse } from "next/server";
import { handleApiError } from "@/server/http/api-helpers";
import { signOutCurrentSession } from "@/server/services/auth-service";

export async function POST() {
  try {
    await signOutCurrentSession();
    return NextResponse.json({ success: true }, { status: 200 });
  } catch (error) {
    return handleApiError(error, "POST /api/auth/signout");
  }
}
