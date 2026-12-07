import { AppShell } from "@/components/layout/app-shell";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { OpportunitiesDirectory } from "@/features/opportunities/components/opportunities-directory";
import { getCurrentSessionUser } from "@/lib/auth/session";
import { listOpportunities } from "@/server/services/opportunity-service";

export const dynamic = "force-dynamic";

export default async function OpportunitiesPage() {
  const sessionUser = await getCurrentSessionUser();
  const data = await listOpportunities(
    { q: "", interest: "", mode: "", costType: "", gradeBand: "", includeExpired: false },
    sessionUser
  );

  const view = (
    <OpportunitiesDirectory
      configured={data.configured}
      opportunities={data.opportunities}
      interests={data.interests}
    />
  );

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
