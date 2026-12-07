import { notFound } from "next/navigation";
import { AppShell } from "@/components/layout/app-shell";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { Alert } from "@/components/ui/alert";
import { InterestDetailView } from "@/features/explore/components/interest-detail-view";
import { getCurrentSessionUser } from "@/lib/auth/session";
import { getInterestDetailBySlug } from "@/server/services/explore-service";

export const dynamic = "force-dynamic";

export default async function InterestDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const sessionUser = await getCurrentSessionUser();
  const { configured, detail } = await getInterestDetailBySlug(slug, sessionUser);

  if (configured && !detail) {
    notFound();
  }

  const content = !configured ? (
    <Alert tone="info" title="Database taxonomy not connected yet">
      Configure Supabase credentials in <code>.env.local</code> and apply migration{" "}
      <code>202611250003_phase3_explore_interests.sql</code> to view field details.
    </Alert>
  ) : detail ? (
    <InterestDetailView detail={detail} isAuthenticated={Boolean(sessionUser)} />
  ) : null;

  if (sessionUser) {
    return <AppShell displayName={sessionUser.account.displayName}>{content}</AppShell>;
  }

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main
        id="main-content"
        className="mx-auto w-full max-w-content flex-1 px-4 py-8 sm:px-6 lg:px-8"
      >
        {content}
      </main>
      <SiteFooter />
    </div>
  );
}
