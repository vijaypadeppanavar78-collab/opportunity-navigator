import { AppShell } from "@/components/layout/app-shell";
import { SavedOpportunitiesView } from "@/features/opportunities/components/saved-opportunities-view";
import { requirePageSessionUser } from "@/lib/auth/session";
import { listSavedOpportunities } from "@/server/services/opportunity-service";

export const dynamic = "force-dynamic";

export default async function SavedOpportunitiesPage() {
  const sessionUser = await requirePageSessionUser("/saved-opportunities");
  const items = await listSavedOpportunities(sessionUser);

  return (
    <AppShell displayName={sessionUser.account.displayName}>
      <SavedOpportunitiesView initialItems={items} />
    </AppShell>
  );
}
