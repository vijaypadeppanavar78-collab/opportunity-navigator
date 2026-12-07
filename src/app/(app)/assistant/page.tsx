import { AppShell } from "@/components/layout/app-shell";
import { AiGuidanceAssistant } from "@/features/ai/components/ai-guidance-assistant";
import { requirePageSessionUser } from "@/lib/auth/session";
import { getAiKillSwitchState } from "@/server/ai/ai-gateway";
import { getStudentGradeBand } from "@/server/services/pathway-service";

export const dynamic = "force-dynamic";

export default async function AssistantPage() {
  const sessionUser = await requirePageSessionUser("/assistant");
  const [switchState, gradeBand] = await Promise.all([
    getAiKillSwitchState(),
    getStudentGradeBand(sessionUser),
  ]);

  return (
    <AppShell displayName={sessionUser.account.displayName}>
      <AiGuidanceAssistant
        aiEnabled={switchState.effectiveEnabled}
        disabledReason={switchState.reason}
        defaultGradeBand={gradeBand ?? undefined}
      />
    </AppShell>
  );
}
