import { NextResponse } from "next/server";
import { isAiEnabled, isSupabaseConfigured } from "@/lib/config/env";
import { getAiKillSwitchState } from "@/server/ai/ai-gateway";

export async function GET() {
  const aiState = await getAiKillSwitchState().catch(() => ({
    effectiveEnabled: false,
    reason: "Unavailable",
  }));

  return NextResponse.json({
    status: "ok",
    timestamp: new Date().toISOString(),
    services: {
      supabaseConfigured: isSupabaseConfigured(),
      aiEnvEnabled: isAiEnabled(),
      aiEffectiveEnabled: aiState.effectiveEnabled,
    },
  });
}
