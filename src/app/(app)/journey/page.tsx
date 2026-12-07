import { AppShell } from "@/components/layout/app-shell";
import { MyJourneyView } from "@/features/explore/components/my-journey-view";
import { requirePageSessionUser } from "@/lib/auth/session";
import { listFollowedInterests } from "@/server/services/explore-service";

export const dynamic = "force-dynamic";

export default async function JourneyPage() {
  const sessionUser = await requirePageSessionUser("/journey");
  const followed = await listFollowedInterests(sessionUser);

  return (
    <AppShell displayName={sessionUser.account.displayName}>
      <MyJourneyView initialInterests={followed} />
    </AppShell>
  );
}
