"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  Activity,
  Bot,
  CheckCircle2,
  Clock,
  ShieldAlert,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { AppErrorResponse } from "@/lib/errors/app-error";
import type { AdminOverviewData } from "@/server/services/admin-service";

export function AdminDashboardView({
  initialData,
}: {
  initialData: AdminOverviewData;
}) {
  const router = useRouter();
  const [data, setData] = React.useState(initialData);
  const [busyKey, setBusyKey] = React.useState<string | null>(null);
  const [statusMsg, setStatusMsg] = React.useState<string | null>(null);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);

  if (!data.configured) {
    return (
      <Alert tone="info" title="Admin database not connected yet">
        Configure Supabase credentials in <code>.env.local</code> and apply migrations{" "}
        <code>202611250001</code> through <code>202611250008</code> to operate admin
        queues.
      </Alert>
    );
  }

  async function refreshOverview() {
    const res = await fetch("/api/admin/overview", { cache: "no-store" });
    if (res.ok) {
      const next = (await res.json()) as AdminOverviewData;
      setData(next);
    }
    router.refresh();
  }

  async function runAction(
    key: string,
    url: string,
    method: "POST" | "PATCH",
    body?: Record<string, unknown>,
    successText?: string
  ) {
    setBusyKey(key);
    setStatusMsg(null);
    setErrorMsg(null);
    try {
      const response = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        ...(body ? { body: JSON.stringify(body) } : {}),
      });
      if (!response.ok) {
        const err = (await response.json()) as AppErrorResponse;
        setErrorMsg(err.error?.message ?? "Action could not be completed.");
        return;
      }
      setStatusMsg(successText ?? "Action recorded in audit log.");
      await refreshOverview();
    } catch {
      setErrorMsg("Network error while performing admin action.");
    } finally {
      setBusyKey(null);
    }
  }

  return (
    <div className="space-y-8">
      {errorMsg ? <Alert tone="danger">{errorMsg}</Alert> : null}
      {statusMsg ? <Alert tone="success">{statusMsg}</Alert> : null}

      {/* Operational Counts */}
      <section aria-labelledby="admin-counts-heading" className="space-y-3">
        <h2 id="admin-counts-heading" className="text-[20px] font-bold text-brand-900">
          Operational queue counts
        </h2>
        <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
          <Card className="p-4 text-center">
            <p className="text-[24px] font-bold text-brand-900">
              {data.counts.totalAccounts}
            </p>
            <p className="text-[12px] text-text-muted">Accounts</p>
          </Card>
          <Card className="p-4 text-center">
            <p className="text-[24px] font-bold text-brand-900">
              {data.counts.pendingOpportunities}
            </p>
            <p className="text-[12px] text-text-muted">Pending opps</p>
          </Card>
          <Card className="p-4 text-center">
            <p className="text-[24px] font-bold text-brand-900">
              {data.counts.pendingMentors}
            </p>
            <p className="text-[12px] text-text-muted">Pending mentors</p>
          </Card>
          <Card className="p-4 text-center">
            <p className="text-[24px] font-bold text-brand-900">
              {data.counts.openReports}
            </p>
            <p className="text-[12px] text-text-muted">Open reports</p>
          </Card>
          <Card className="p-4 text-center">
            <p className="text-[24px] font-bold text-danger">
              {data.counts.urgentReports}
            </p>
            <p className="text-[12px] text-text-muted">Urgent safety</p>
          </Card>
          <Card className="p-4 text-center">
            <p className="text-[24px] font-bold text-brand-900">
              {data.counts.deletionRequests}
            </p>
            <p className="text-[12px] text-text-muted">Deletion reqs</p>
          </Card>
        </div>
      </section>

      {/* AI Kill Switch & Aggregate Analytics */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="space-y-4">
          <CardHeader className="mb-0">
            <div className="flex items-center justify-between gap-2">
              <CardTitle className="flex items-center gap-2">
                <Bot className="h-5 w-5 text-brand-700" aria-hidden="true" />
                <span>AI Guidance Kill Switch</span>
              </CardTitle>
              <Badge tone={data.aiKillSwitch.effectiveEnabled ? "success" : "warning"}>
                {data.aiKillSwitch.effectiveEnabled ? "Active" : "Paused"}
              </Badge>
            </div>
            <CardDescription>{data.aiKillSwitch.reason}</CardDescription>
          </CardHeader>

          <div className="flex flex-wrap gap-2">
            <Button
              variant={data.aiKillSwitch.dbEnabled ? "destructive" : "primary"}
              isLoading={busyKey === "kill-switch"}
              onClick={() =>
                runAction(
                  "kill-switch",
                  "/api/admin/ai/kill-switch",
                  "POST",
                  {
                    enabled: !data.aiKillSwitch.dbEnabled,
                    reason: data.aiKillSwitch.dbEnabled
                      ? "Paused by administrator from Admin Console"
                      : "Enabled by administrator from Admin Console",
                  },
                  "AI kill switch updated."
                )
              }
            >
              {data.aiKillSwitch.dbEnabled ? "Disable AI assistant" : "Enable AI assistant"}
            </Button>
          </div>
        </Card>

        <Card className="space-y-3">
          <CardHeader className="mb-0">
            <CardTitle className="flex items-center gap-2">
              <Activity className="h-5 w-5 text-brand-700" aria-hidden="true" />
              <span>Privacy-preserving pilot analytics</span>
            </CardTitle>
            <CardDescription>
              Aggregated counts only—zero individual student tracking.
            </CardDescription>
          </CardHeader>
          <dl className="grid grid-cols-2 gap-3 text-[13px]">
            <div className="rounded-control border border-border bg-background p-3">
              <dt className="text-text-muted">Followed interests</dt>
              <dd className="text-[18px] font-bold text-brand-900">
                {data.analytics.followedInterestsTotal}
              </dd>
            </div>
            <div className="rounded-control border border-border bg-background p-3">
              <dt className="text-text-muted">Completed activities</dt>
              <dd className="text-[18px] font-bold text-brand-900">
                {data.analytics.completedActivitiesTotal}
              </dd>
            </div>
            <div className="rounded-control border border-border bg-background p-3">
              <dt className="text-text-muted">Saved opportunities</dt>
              <dd className="text-[18px] font-bold text-brand-900">
                {data.analytics.savedOpportunitiesTotal}
              </dd>
            </div>
            <div className="rounded-control border border-border bg-background p-3">
              <dt className="text-text-muted">AI safety blocks/redirects</dt>
              <dd className="text-[18px] font-bold text-brand-900">
                {data.analytics.aiBlockedOrRedirectedTotal} /{" "}
                {data.analytics.aiInteractionsTotal}
              </dd>
            </div>
          </dl>
        </Card>
      </div>

      {/* Opportunity Verification & Expiry Queue */}
      <Card className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <CardTitle>Opportunity verification &amp; expiry queue</CardTitle>
            <CardDescription>
              Verify official sources before publishing or sweep expired deadlines.
            </CardDescription>
          </div>
          <Button
            variant="secondary"
            isLoading={busyKey === "expire-stale"}
            onClick={() =>
              runAction(
                "expire-stale",
                "/api/admin/opportunities/expire-stale",
                "POST",
                undefined,
                "Stale deadline expiry sweep completed."
              )
            }
          >
            <Clock className="h-4 w-4" aria-hidden="true" />
            Expire stale listings
          </Button>
        </div>

        {data.opportunityQueue.length === 0 ? (
          <p className="text-[14px] text-text-muted">No opportunities in queue.</p>
        ) : (
          <div className="space-y-3">
            {data.opportunityQueue.map((opp) => (
              <div
                key={opp.id}
                className="flex flex-col gap-3 rounded-control border border-border bg-background p-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-semibold text-brand-900">{opp.title}</p>
                    <Badge tone="info">{opp.verificationStatus}</Badge>
                    {opp.isSampleDemo ? <Badge tone="warning">Sample</Badge> : null}
                  </div>
                  <p className="text-[13px] text-text-muted">
                    {opp.organizerName} &bull; {opp.sourceUrl}
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  <Button
                    variant="secondary"
                    isLoading={busyKey === `opp-v-${opp.id}`}
                    onClick={() =>
                      runAction(
                        `opp-v-${opp.id}`,
                        `/api/admin/opportunities/${opp.id}/verify`,
                        "POST",
                        {
                          decision: "verified",
                          evidenceNote: "Reviewed source URL and eligibility via Admin Console.",
                        },
                        "Opportunity marked verified."
                      )
                    }
                  >
                    <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                    Verify
                  </Button>
                  <Button
                    variant="ghost"
                    isLoading={busyKey === `opp-r-${opp.id}`}
                    onClick={() =>
                      runAction(
                        `opp-r-${opp.id}`,
                        `/api/admin/opportunities/${opp.id}/verify`,
                        "POST",
                        {
                          decision: "needs_update",
                          evidenceNote: "Flagged for source/date re-verification.",
                        },
                        "Marked as needs update."
                      )
                    }
                  >
                    Needs update
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* Mentor Verification & Suspension Queue */}
      <Card className="space-y-4">
        <CardHeader className="mb-0">
          <CardTitle className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-brand-700" aria-hidden="true" />
            <span>Mentor &amp; provider moderation</span>
          </CardTitle>
        </CardHeader>

        {data.mentorQueue.length === 0 ? (
          <p className="text-[14px] text-text-muted">No mentor profiles submitted yet.</p>
        ) : (
          <div className="space-y-3">
            {data.mentorQueue.map((mentor) => (
              <div
                key={mentor.id}
                className="flex flex-col gap-3 rounded-control border border-border bg-background p-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-semibold text-brand-900">{mentor.displayName}</p>
                    <Badge tone="info">{mentor.verificationStatus}</Badge>
                    <Badge
                      tone={mentor.moderationStatus === "active" ? "success" : "danger"}
                    >
                      {mentor.moderationStatus}
                    </Badge>
                  </div>
                  <p className="text-[13px] text-text-muted">{mentor.headline}</p>
                </div>

                <div className="flex flex-wrap gap-2">
                  <Button
                    variant="secondary"
                    isLoading={busyKey === `m-v-${mentor.id}`}
                    onClick={() =>
                      runAction(
                        `m-v-${mentor.id}`,
                        `/api/admin/mentors/${mentor.id}/verify`,
                        "POST",
                        {
                          verificationStatus: "verified",
                          moderationStatus: "active",
                          verificationScope:
                            "Identity and stated credentials checked by Opportunity Navigator staff.",
                        },
                        "Mentor verified."
                      )
                    }
                  >
                    Verify mentor
                  </Button>
                  <Button
                    variant="destructive"
                    isLoading={busyKey === `m-s-${mentor.id}`}
                    onClick={() =>
                      runAction(
                        `m-s-${mentor.id}`,
                        `/api/admin/mentors/${mentor.id}/verify`,
                        "POST",
                        {
                          verificationStatus: "rejected",
                          moderationStatus: "suspended",
                          verificationScope: "Suspended by administrator.",
                        },
                        "Mentor suspended."
                      )
                    }
                  >
                    Suspend
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* Reports & Safeguarding Escalation Queue */}
      <Card className="space-y-4">
        <CardHeader className="mb-0">
          <CardTitle className="flex items-center gap-2">
            <ShieldAlert className="h-5 w-5 text-danger" aria-hidden="true" />
            <span>Reports &amp; safeguarding escalation</span>
          </CardTitle>
        </CardHeader>

        {data.reportQueue.length === 0 ? (
          <p className="text-[14px] text-text-muted">No open reports.</p>
        ) : (
          <div className="space-y-3">
            {data.reportQueue.map((rep) => (
              <div
                key={rep.id}
                className="space-y-3 rounded-control border border-border bg-background p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone="neutral">{rep.targetType}</Badge>
                    <Badge
                      tone={
                        rep.priority === "safeguarding_urgent" ? "danger" : "warning"
                      }
                    >
                      {rep.priority}
                    </Badge>
                    {rep.assignedOwner ? (
                      <Badge tone="info">Owner: {rep.assignedOwner}</Badge>
                    ) : null}
                  </div>
                  <Badge tone="neutral">{rep.status}</Badge>
                </div>

                <p className="text-[14px] text-text">{rep.details}</p>

                <div className="flex flex-wrap gap-2">
                  <Button
                    variant="secondary"
                    isLoading={busyKey === `rep-res-${rep.id}`}
                    onClick={() =>
                      runAction(
                        `rep-res-${rep.id}`,
                        `/api/admin/reports/${rep.id}/action`,
                        "POST",
                        {
                          status: "resolved",
                          suspendTargetMentor: false,
                          resolutionNote: "Reviewed and resolved by moderator.",
                        },
                        "Report resolved."
                      )
                    }
                  >
                    Resolve
                  </Button>
                  <Button
                    variant="destructive"
                    isLoading={busyKey === `rep-esc-${rep.id}`}
                    onClick={() =>
                      runAction(
                        `rep-esc-${rep.id}`,
                        `/api/admin/reports/${rep.id}/escalate`,
                        "POST",
                        {
                          assignedOwner: "Safeguarding Lead",
                          escalationNote:
                            "Escalated for priority safeguarding review per OPERATIONS.md.",
                        },
                        "Escalated to Safeguarding Lead."
                      )
                    }
                  >
                    <XCircle className="h-4 w-4" aria-hidden="true" />
                    Escalate safeguarding
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* Audit Log */}
      <Card className="space-y-3">
        <CardHeader className="mb-0">
          <CardTitle>Recent audit log</CardTitle>
          <CardDescription>
            Every verification, moderation decision, and kill-switch update is audited.
          </CardDescription>
        </CardHeader>
        {data.recentAuditLogs.length === 0 ? (
          <p className="text-[14px] text-text-muted">No audit events recorded yet.</p>
        ) : (
          <ul className="space-y-1.5 text-[13px]">
            {data.recentAuditLogs.map((log) => (
              <li
                key={log.id}
                className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-1.5"
              >
                <span className="font-mono text-text">{log.action}</span>
                <span className="text-text-muted">
                  {log.targetType} &bull;{" "}
                  {new Date(log.createdAt).toLocaleString("en-IN")}
                </span>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
