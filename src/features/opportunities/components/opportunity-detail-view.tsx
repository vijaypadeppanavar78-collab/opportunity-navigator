"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Bookmark,
  ExternalLink,
  Flag,
  ShieldAlert,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select } from "@/components/ui/input";
import {
  COST_TYPE_LABELS,
  MODE_LABELS,
  REPORT_REASON_CATEGORIES,
  REPORT_REASON_LABELS,
  SAVED_APPLICATION_STATUSES,
  SAVED_STATUS_LABELS,
} from "@/features/opportunities/schemas";
import type { AppErrorResponse } from "@/lib/errors/app-error";
import type { OpportunitySummary, SavedApplicationStatus } from "@/types/domain";

export function OpportunityDetailView({
  opportunity,
  initialSavedNote,
  isAuthenticated,
}: {
  opportunity: OpportunitySummary;
  initialSavedNote: string;
  isAuthenticated: boolean;
}) {
  const router = useRouter();
  const [isSaved, setIsSaved] = React.useState(opportunity.isSaved);
  const [appStatus, setAppStatus] = React.useState<SavedApplicationStatus>(
    opportunity.savedStatus ?? "saved"
  );
  const [notes, setNotes] = React.useState(initialSavedNote);
  const [saveBusy, setSaveBusy] = React.useState(false);
  const [saveMsg, setSaveMsg] = React.useState<string | null>(null);
  const [saveErr, setSaveErr] = React.useState<string | null>(null);

  const [reportCategory, setReportCategory] = React.useState<
    (typeof REPORT_REASON_CATEGORIES)[number]
  >("inaccurate_info");
  const [reportDetails, setReportDetails] = React.useState("");
  const [reportBusy, setReportBusy] = React.useState(false);
  const [reportMsg, setReportMsg] = React.useState<string | null>(null);
  const [reportErr, setReportErr] = React.useState<string | null>(null);

  async function handleSave() {
    setSaveBusy(true);
    setSaveMsg(null);
    setSaveErr(null);
    try {
      const response = await fetch(`/api/opportunities/${opportunity.id}/save`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ applicationStatus: appStatus, notes }),
      });

      if (!response.ok) {
        const err = (await response.json()) as AppErrorResponse;
        setSaveErr(err.error?.message ?? "Could not save opportunity.");
        return;
      }

      setIsSaved(true);
      setSaveMsg("Saved to your opportunities list.");
      router.refresh();
    } catch {
      setSaveErr("Network error while saving opportunity.");
    } finally {
      setSaveBusy(false);
    }
  }

  async function handleUnsave() {
    setSaveBusy(true);
    setSaveMsg(null);
    setSaveErr(null);
    try {
      const response = await fetch(`/api/opportunities/${opportunity.id}/save`, {
        method: "DELETE",
      });
      if (!response.ok) {
        const err = (await response.json()) as AppErrorResponse;
        setSaveErr(err.error?.message ?? "Could not remove saved opportunity.");
        return;
      }
      setIsSaved(false);
      setSaveMsg("Removed from your saved opportunities.");
      router.refresh();
    } catch {
      setSaveErr("Network error while removing saved opportunity.");
    } finally {
      setSaveBusy(false);
    }
  }

  async function handleReportSubmit(e: React.FormEvent) {
    e.preventDefault();
    setReportBusy(true);
    setReportMsg(null);
    setReportErr(null);
    try {
      const response = await fetch(`/api/opportunities/${opportunity.id}/report`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          reasonCategory: reportCategory,
          details: reportDetails,
        }),
      });

      if (!response.ok) {
        const err = (await response.json()) as AppErrorResponse;
        setReportErr(err.error?.message ?? "Could not submit report.");
        return;
      }

      setReportDetails("");
      setReportMsg("Thank you. Your report has been submitted for review.");
    } catch {
      setReportErr("Network error while submitting report.");
    } finally {
      setReportBusy(false);
    }
  }

  return (
    <div className="space-y-8">
      <div className="space-y-3">
        <Link
          href="/opportunities"
          className="inline-flex min-h-[44px] items-center gap-1.5 text-[14px] font-semibold text-brand-700 hover:underline"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Opportunities
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          {opportunity.effectiveExpired ? (
            <Badge tone="danger">Expired listing</Badge>
          ) : opportunity.verificationStatus === "verified" ? (
            <Badge tone="success">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              Verified source
            </Badge>
          ) : (
            <Badge tone="warning">Needs update</Badge>
          )}

          {opportunity.isSampleDemo ? (
            <Badge tone="warning">Sample / Demo Content (not a live listing)</Badge>
          ) : null}

          {opportunity.isGovernmentProgramme ? (
            <Badge tone="info">Official Public Programme Info</Badge>
          ) : null}

          {opportunity.interestName ? (
            <Badge tone="brand">{opportunity.interestName}</Badge>
          ) : null}
        </div>

        <h1 className="text-[28px] font-bold leading-[1.2] text-brand-900 sm:text-[32px]">
          {opportunity.title}
        </h1>
        <p className="text-[15px] font-semibold text-brand-700">
          Organizer: {opportunity.organizerName}
        </p>
        <p className="max-w-3xl text-[16px] leading-[1.55] text-text-muted">
          {opportunity.description}
        </p>
      </div>

      {opportunity.effectiveExpired ? (
        <Alert tone="danger" title="This opportunity has expired">
          Its deadline or programme period has passed. Review newer active opportunities
          instead.
        </Alert>
      ) : null}

      {opportunity.isGovernmentProgramme ? (
        <Alert tone="info" title="Independent information — no guaranteed selection or funding">
          Opportunity Navigator is not affiliated with government schemes unless explicitly
          documented. Selection, scholarships, and funding depend strictly on official rules
          and are never guaranteed.
        </Alert>
      ) : null}

      <div className="grid gap-4 md:grid-cols-2">
        <Card className="space-y-3">
          <CardHeader className="mb-0">
            <CardTitle>Eligibility &amp; logistics</CardTitle>
          </CardHeader>
          <dl className="space-y-2.5 text-[14px]">
            <div className="flex justify-between gap-3 border-b border-border pb-2">
              <dt className="text-text-muted">Format &amp; Location</dt>
              <dd className="text-right font-semibold text-text">
                {MODE_LABELS[opportunity.mode]} &bull; {opportunity.cityRegion}
              </dd>
            </div>
            <div className="flex justify-between gap-3 border-b border-border pb-2">
              <dt className="text-text-muted">Age range</dt>
              <dd className="text-right font-semibold text-text">
                {opportunity.ageMin || opportunity.ageMax
                  ? `${opportunity.ageMin ?? "?"}–${opportunity.ageMax ?? "?"} years`
                  : "See official source"}
              </dd>
            </div>
            <div className="flex justify-between gap-3 border-b border-border pb-2">
              <dt className="text-text-muted">Cost category</dt>
              <dd className="text-right font-semibold text-text">
                {COST_TYPE_LABELS[opportunity.costType]}
              </dd>
            </div>
            <div className="space-y-1 border-b border-border pb-2">
              <dt className="text-text-muted">Cost &amp; fee notes</dt>
              <dd className="text-text">{opportunity.costSummary}</dd>
            </div>
            <div className="space-y-1">
              <dt className="text-text-muted">Eligibility details</dt>
              <dd className="text-text">{opportunity.eligibilitySummary}</dd>
            </div>
          </dl>
        </Card>

        <Card className="space-y-3">
          <CardHeader className="mb-0">
            <CardTitle>Verification &amp; source metadata</CardTitle>
            <CardDescription>
              Check the official source directly with a parent or guardian before applying.
            </CardDescription>
          </CardHeader>
          <dl className="space-y-2.5 text-[14px]">
            <div className="flex justify-between gap-3 border-b border-border pb-2">
              <dt className="text-text-muted">Source</dt>
              <dd className="text-right font-semibold text-text">
                {opportunity.sourceLabel}
              </dd>
            </div>
            <div className="flex justify-between gap-3 border-b border-border pb-2">
              <dt className="text-text-muted">Last checked</dt>
              <dd className="text-right font-semibold text-text">
                {opportunity.lastCheckedAt
                  ? new Date(opportunity.lastCheckedAt).toLocaleDateString("en-IN")
                  : "Not recorded"}
              </dd>
            </div>
            <div className="flex justify-between gap-3 border-b border-border pb-2">
              <dt className="text-text-muted">Deadline</dt>
              <dd className="text-right font-semibold text-text">
                {opportunity.deadlineAt
                  ? new Date(opportunity.deadlineAt).toLocaleDateString("en-IN")
                  : "Ongoing / check source"}
              </dd>
            </div>
          </dl>

          <div className="flex flex-wrap gap-2 pt-2">
            <a
              href={opportunity.sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-control border border-border bg-surface px-4 text-[14px] font-semibold text-brand-900 hover:bg-surface-muted"
            >
              <span>Open source link</span>
              <ExternalLink className="h-4 w-4" aria-hidden="true" />
            </a>
            {opportunity.applicationUrl && !opportunity.effectiveExpired ? (
              <a
                href={opportunity.applicationUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-control bg-brand-900 px-4 text-[14px] font-semibold text-white hover:bg-brand-700"
              >
                <span>Official portal</span>
                <ExternalLink className="h-4 w-4" aria-hidden="true" />
              </a>
            ) : null}
          </div>
        </Card>
      </div>

      {/* Save & Application Status Tracking */}
      <Card className="space-y-4">
        <CardHeader className="mb-0">
          <CardTitle className="flex items-center gap-2">
            <Bookmark className="h-5 w-5 text-brand-700" aria-hidden="true" />
            <span>Save &amp; track status</span>
          </CardTitle>
          <CardDescription>
            Keep this opportunity on your dashboard and track whether you are planning to
            apply with your guardian.
          </CardDescription>
        </CardHeader>

        {!isAuthenticated ? (
          <div className="flex flex-wrap items-center gap-3">
            <Link
              href={`/login?next=${encodeURIComponent(`/opportunities/${opportunity.id}`)}`}
              className="inline-flex min-h-[44px] items-center rounded-control bg-brand-900 px-4 text-[14px] font-semibold text-white hover:bg-brand-700"
            >
              Sign in to save
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {saveErr ? <Alert tone="danger">{saveErr}</Alert> : null}
            {saveMsg ? <Alert tone="success">{saveMsg}</Alert> : null}

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label
                  htmlFor="saved-status"
                  className="block text-[14px] font-semibold text-text"
                >
                  Your status
                </label>
                <Select
                  id="saved-status"
                  value={appStatus}
                  onChange={(e) => setAppStatus(e.target.value as SavedApplicationStatus)}
                >
                  {SAVED_APPLICATION_STATUSES.map((st) => (
                    <option key={st} value={st}>
                      {SAVED_STATUS_LABELS[st]}
                    </option>
                  ))}
                </Select>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="saved-notes"
                  className="block text-[14px] font-semibold text-text"
                >
                  Personal note (optional)
                </label>
                <input
                  id="saved-notes"
                  type="text"
                  maxLength={400}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="e.g., Ask guardian on Sunday"
                  className="min-h-[44px] w-full rounded-control border border-border bg-surface px-3.5 text-[14px] text-text"
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <Button onClick={handleSave} isLoading={saveBusy}>
                {isSaved ? "Update saved status" : "Save opportunity"}
              </Button>
              {isSaved ? (
                <Button variant="ghost" onClick={handleUnsave} isLoading={saveBusy}>
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                  Remove
                </Button>
              ) : null}
            </div>
          </div>
        )}
      </Card>

      {/* Report / Correction Flow */}
      <Card className="space-y-4 border-border">
        <CardHeader className="mb-0">
          <CardTitle className="flex items-center gap-2">
            <Flag className="h-5 w-5 text-danger" aria-hidden="true" />
            <span>Report an error or concern</span>
          </CardTitle>
          <CardDescription>
            Notice an outdated deadline, broken source link, or unsafe claim? Let moderators
            know.
          </CardDescription>
        </CardHeader>

        {!isAuthenticated ? (
          <p className="text-[14px] text-text-muted">
            <Link
              href={`/login?next=${encodeURIComponent(`/opportunities/${opportunity.id}`)}`}
              className="font-semibold text-brand-700 hover:underline"
            >
              Sign in
            </Link>{" "}
            to submit a correction or safety report.
          </p>
        ) : (
          <form onSubmit={handleReportSubmit} className="space-y-3">
            {reportErr ? <Alert tone="danger">{reportErr}</Alert> : null}
            {reportMsg ? <Alert tone="success">{reportMsg}</Alert> : null}

            <div className="space-y-1.5">
              <label
                htmlFor="report-reason"
                className="block text-[14px] font-semibold text-text"
              >
                Reason
              </label>
              <Select
                id="report-reason"
                value={reportCategory}
                onChange={(e) =>
                  setReportCategory(
                    e.target.value as (typeof REPORT_REASON_CATEGORIES)[number]
                  )
                }
              >
                {REPORT_REASON_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {REPORT_REASON_LABELS[cat]}
                  </option>
                ))}
              </Select>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="report-details"
                className="block text-[14px] font-semibold text-text"
              >
                Details (10–600 characters)
              </label>
              <textarea
                id="report-details"
                rows={2}
                maxLength={600}
                value={reportDetails}
                onChange={(e) => setReportDetails(e.target.value)}
                placeholder="Explain what needs correction or review..."
                className="w-full rounded-control border border-border bg-surface px-3 py-2 text-[14px] text-text"
              />
            </div>

            <Button
              type="submit"
              variant="secondary"
              isLoading={reportBusy}
              disabled={reportDetails.trim().length < 10}
            >
              <ShieldAlert className="h-4 w-4" aria-hidden="true" />
              Submit report
            </Button>
          </form>
        )}
      </Card>
    </div>
  );
}
