import { notFound } from "next/navigation";
import { z } from "zod";
import { AppShell } from "@/components/layout/app-shell";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { Alert } from "@/components/ui/alert";
import { OpportunityDetailView } from "@/features/opportunities/components/opportunity-detail-view";
import { getCurrentSessionUser } from "@/lib/auth/session";
import { getOpportunityDetail } from "@/server/services/opportunity-service";

export const dynamic = "force-dynamic";

const uuidSchema = z.string().uuid();

export default async function OpportunityDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!uuidSchema.safeParse(id).success) {
    notFound();
  }

  const sessionUser = await getCurrentSessionUser();
  const result = await getOpportunityDetail(id, sessionUser);

  if (result.configured && !result.opportunity) {
    notFound();
  }

  const view = !result.configured ? (
    <Alert tone="info" title="Opportunities database not connected yet">
      Configure Supabase credentials in <code>.env.local</code> and apply migration{" "}
      <code>202611250005_phase5_opportunities.sql</code> to view opportunity details.
    </Alert>
  ) : result.opportunity ? (
    <OpportunityDetailView
      opportunity={result.opportunity}
      initialSavedNote={result.savedNote}
      isAuthenticated={Boolean(sessionUser)}
    />
  ) : null;

  if (sessionUser) {
    return <AppShell displayName={sessionUser.account.displayName}>{view}</AppShell>;
  }

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main
        id="main-content"
        className="mx-auto w-full max-w-content flex-1 px-4 py-8 sm:px-6 lg:px-8"
      >
        {view}
      </main>
      <SiteFooter />
    </div>
  );
}
