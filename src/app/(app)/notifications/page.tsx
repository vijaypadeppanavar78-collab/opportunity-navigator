import Link from "next/link";
import { ArrowLeft, Bell } from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { requirePageSessionUser } from "@/lib/auth/session";
import { getStudentDashboardData } from "@/server/services/dashboard-service";

export const dynamic = "force-dynamic";

export default async function NotificationsPage() {
  const sessionUser = await requirePageSessionUser("/notifications");
  const data = await getStudentDashboardData(sessionUser);

  return (
    <AppShell displayName={sessionUser.account.displayName}>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <h1 className="text-[28px] font-bold text-brand-900 sm:text-[32px]">
              Notifications
            </h1>
            <p className="text-[15px] text-text-muted">
              Account alerts and updates scoped privately to your account.
            </p>
          </div>
          <Link
            href="/dashboard"
            className="inline-flex min-h-[44px] items-center gap-2 rounded-control border border-border bg-surface px-4 text-[14px] font-semibold text-brand-900 hover:bg-surface-muted"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to Dashboard
          </Link>
        </div>

        <Card className="space-y-4">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Bell className="h-5 w-5 text-brand-700" aria-hidden="true" />
              <span>Your alerts</span>
            </CardTitle>
            <CardDescription>
              Opportunity match notifications will appear here once verified listings launch in
              Phase 5.
            </CardDescription>
          </CardHeader>

          {data.notificationsStatus === "unavailable" ? (
            <Alert tone="warning" title="Notifications temporarily unavailable">
              We could not load your notifications right now. Please try again shortly.
            </Alert>
          ) : data.notifications.length === 0 ? (
            <div className="rounded-control border border-dashed border-border bg-background p-6 text-center">
              <p className="text-[15px] font-semibold text-text">
                No notifications yet
              </p>
              <p className="mt-1 text-[14px] text-text-muted">
                When your account or followed interests have updates, they will show up here.
              </p>
            </div>
          ) : (
            <ul className="space-y-3">
              {data.notifications.map((note) => (
                <li
                  key={note.id}
                  className="rounded-control border border-border bg-background p-4"
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-semibold text-text">{note.title}</p>
                    {!note.readAt ? <Badge tone="info">New</Badge> : null}
                  </div>
                  <p className="mt-1 text-[14px] text-text-muted">{note.message}</p>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </AppShell>
  );
}
