import Link from "next/link";
import { AppShell } from "@/components/layout/app-shell";
import { Badge } from "@/components/ui/badge";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { DeletionRequestForm } from "@/features/auth/components/deletion-request-form";
import { SignOutButton } from "@/features/auth/components/sign-out-button";
import { authEmailToDisplayIdentifier } from "@/features/auth/schemas";
import { ROLE_LABELS } from "@/lib/auth/permissions";
import { requirePageSessionUser } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

export default async function ProfilePage() {
  const sessionUser = await requirePageSessionUser("/profile");

  return (
    <AppShell displayName={sessionUser.account.displayName}>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <h1 className="text-[28px] font-bold text-brand-900 sm:text-[32px]">
              Account &amp; Privacy
            </h1>
            <p className="text-[15px] text-text-muted">
              Manage your session, review privacy details, or request account deletion.
            </p>
          </div>
          <SignOutButton />
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          <Card className="space-y-4">
            <CardHeader>
              <CardTitle>Account details</CardTitle>
              <CardDescription>
                Only minimal account details are stored during sign-up.
              </CardDescription>
            </CardHeader>
            <dl className="space-y-3 text-[14px]">
              <div className="flex items-center justify-between border-b border-border pb-2">
                <dt className="text-text-muted">Display name</dt>
                <dd className="font-semibold text-text">{sessionUser.account.displayName}</dd>
              </div>
              <div className="flex items-center justify-between border-b border-border pb-2">
                <dt className="text-text-muted">Username</dt>
                <dd className="font-semibold text-text">
                  {authEmailToDisplayIdentifier(sessionUser.email)}
                </dd>
              </div>
              <div className="flex items-center justify-between border-b border-border pb-2">
                <dt className="text-text-muted">Role</dt>
                <dd>
                  <Badge tone="brand">{ROLE_LABELS[sessionUser.account.role]}</Badge>
                </dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-text-muted">Status</dt>
                <dd>
                  <Badge tone="success">Active</Badge>
                </dd>
              </div>
            </dl>
            <div className="flex flex-wrap items-center gap-4 pt-2">
              <Link
                href="/safety"
                className="text-[14px] font-semibold text-brand-700 hover:underline"
              >
                Read Child Safety &amp; Privacy Notice
              </Link>
              <a
                href="/api/account/export"
                className="inline-flex min-h-[44px] items-center rounded-control border border-border bg-surface px-4 text-[14px] font-semibold text-brand-900 hover:bg-surface-muted"
              >
                Download my data (JSON)
              </a>
            </div>
          </Card>

          <Card className="space-y-4 border-danger/20">
            <CardHeader>
              <CardTitle>Request account deletion</CardTitle>
              <CardDescription>
                Submitting a deletion request marks your account inactive and signs you out
                immediately.
              </CardDescription>
            </CardHeader>
            <DeletionRequestForm />
          </Card>
        </div>
      </div>
    </AppShell>
  );
}
