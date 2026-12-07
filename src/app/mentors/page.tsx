import { AppShell } from "@/components/layout/app-shell";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { MentorsDirectory } from "@/features/mentors/components/mentors-directory";
import { getCurrentSessionUser } from "@/lib/auth/session";
import { listVerifiedMentors } from "@/server/services/mentor-service";

export const dynamic = "force-dynamic";

export default async function MentorsPage() {
  const sessionUser = await getCurrentSessionUser();
  const data = await listVerifiedMentors({}, sessionUser);

  const view = (
    <MentorsDirectory configured={data.configured} mentors={data.mentors} />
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
