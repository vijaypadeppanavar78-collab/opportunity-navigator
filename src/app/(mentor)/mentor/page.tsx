import Link from "next/link";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { Badge } from "@/components/ui/badge";
import { SignOutButton } from "@/features/auth/components/sign-out-button";
import { MentorPortalView } from "@/features/mentors/components/mentor-portal-view";
import { ROLE_LABELS } from "@/lib/auth/permissions";
import { requirePageRole } from "@/lib/auth/session";
import {
  getMyMentorProfile,
  listMentorApprovedRequests,
} from "@/server/services/mentor-service";

export const dynamic = "force-dynamic";

export default async function MentorPortalPage() {
  const sessionUser = await requirePageRole("/mentor", ["mentor", "provider", "admin"]);
  const [profile, requests] = await Promise.all([
    getMyMentorProfile(sessionUser),
    listMentorApprovedRequests(sessionUser),
  ]);

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader isAuthenticated />
      <main
        id="main-content"
        className="mx-auto w-full max-w-content flex-1 space-y-6 px-4 py-10 sm:px-6 lg:px-8"
      >
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <Badge tone="brand">{ROLE_LABELS[sessionUser.account.role]}</Badge>
            <h1 className="text-[28px] font-bold text-brand-900">
              Welcome, {sessionUser.account.displayName}
            </h1>
          </div>
          <div className="flex items-center gap-2">
            <Link
              href="/profile"
              className="inline-flex min-h-[44px] items-center rounded-control border border-border bg-surface px-4 text-[14px] font-semibold text-brand-900 hover:bg-surface-muted"
            >
              Account &amp; Privacy
            </Link>
            <SignOutButton />
          </div>
        </div>

        <MentorPortalView initialProfile={profile} initialRequests={requests} />
      </main>
      <SiteFooter />
    </div>
  );
}
