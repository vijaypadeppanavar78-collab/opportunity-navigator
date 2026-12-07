"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Ban,
  Flag,
  Send,
  ShieldCheck,
} from "lucide-react";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Select } from "@/components/ui/input";
import { PRICING_TYPE_LABELS } from "@/features/mentors/schemas";
import {
  MODE_LABELS,
  REPORT_REASON_CATEGORIES,
  REPORT_REASON_LABELS,
} from "@/features/opportunities/schemas";
import type { AppErrorResponse } from "@/lib/errors/app-error";
import type { MentorPublicProfile } from "@/types/domain";

export function MentorDetailView({
  mentor,
  isAuthenticated,
}: {
  mentor: MentorPublicProfile;
  isAuthenticated: boolean;
}) {
  const router = useRouter();
  const [topic, setTopic] = React.useState("");
  const [studentMessage, setStudentMessage] = React.useState("");
  const [reqBusy, setReqBusy] = React.useState(false);
  const [reqMsg, setReqMsg] = React.useState<string | null>(null);
  const [reqErr, setReqErr] = React.useState<string | null>(null);

  const [reportCategory, setReportCategory] = React.useState<
    (typeof REPORT_REASON_CATEGORIES)[number]
  >("suspicious_contact");
  const [reportDetails, setReportDetails] = React.useState("");
  const [safetyMsg, setSafetyMsg] = React.useState<string | null>(null);
  const [safetyErr, setSafetyErr] = React.useState<string | null>(null);
  const [safetyBusy, setSafetyBusy] = React.useState(false);

  async function handleRequestSubmit(e: React.FormEvent) {
    e.preventDefault();
    setReqBusy(true);
    setReqMsg(null);
    setReqErr(null);
    try {
      const response = await fetch("/api/mentor-requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mentorProfileId: mentor.id,
          topic,
          studentMessage,
        }),
      });

      const payload = (await response.json()) as AppErrorResponse & {
        request?: { id: string };
      };

      if (!response.ok) {
        setReqErr(
          payload.error?.message ?? "Could not send your guardian-mediated request."
        );
        return;
      }

      setTopic("");
      setStudentMessage("");
      setReqMsg(
        "Request sent to your linked parent or guardian for approval. No contact occurs until they approve."
      );
    } catch {
      setReqErr("Network error while sending request.");
    } finally {
      setReqBusy(false);
    }
  }

  async function handleBlock() {
    setSafetyBusy(true);
    setSafetyErr(null);
    setSafetyMsg(null);
    try {
      const response = await fetch(`/api/mentors/${mentor.id}/block`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason: "Blocked by user" }),
      });
      if (!response.ok) {
        const err = (await response.json()) as AppErrorResponse;
        setSafetyErr(err.error?.message ?? "Could not block this profile.");
        return;
      }
      router.push("/mentors");
      router.refresh();
    } catch {
      setSafetyErr("Network error while blocking profile.");
    } finally {
      setSafetyBusy(false);
    }
  }

  async function handleReport(e: React.FormEvent) {
    e.preventDefault();
    setSafetyBusy(true);
    setSafetyErr(null);
    setSafetyMsg(null);
    try {
      const response = await fetch(`/api/mentors/${mentor.id}/report`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          reasonCategory: reportCategory,
          details: reportDetails,
        }),
      });
      if (!response.ok) {
        const err = (await response.json()) as AppErrorResponse;
        setSafetyErr(err.error?.message ?? "Could not submit report.");
        return;
      }
      setReportDetails("");
      setSafetyMsg("Safety report recorded for moderator review.");
    } catch {
      setSafetyErr("Network error while submitting report.");
    } finally {
      setSafetyBusy(false);
    }
  }

  return (
    <div className="space-y-8">
      <div className="space-y-3">
        <Link
          href="/mentors"
          className="inline-flex min-h-[44px] items-center gap-1.5 text-[14px] font-semibold text-brand-700 hover:underline"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Verified Mentors
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          <Badge tone="success">
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            Verified mentor
          </Badge>
          {mentor.isSponsored ? (
            <Badge tone="warning">Sponsored placement</Badge>
          ) : null}
          <Badge tone="neutral">{PRICING_TYPE_LABELS[mentor.pricingType]}</Badge>
        </div>

        <h1 className="text-[28px] font-bold leading-[1.2] text-brand-900 sm:text-[32px]">
          {mentor.displayName}
        </h1>
        <p className="text-[16px] font-semibold text-brand-700">{mentor.headline}</p>
        <p className="max-w-3xl text-[16px] leading-[1.55] text-text-muted">
          {mentor.bio}
        </p>
      </div>

      <Alert tone="info" title="What verification means">
        {mentor.verificationScope}
        {mentor.verifiedAt
          ? ` (Verified ${new Date(mentor.verifiedAt).toLocaleDateString("en-IN")})`
          : ""}
        . Opportunity Navigator does not share personal student contact details publicly or
        permit unmoderated adult-to-minor direct messaging.
      </Alert>

      <div className="grid gap-4 md:grid-cols-2">
        <Card className="space-y-3">
          <CardHeader className="mb-0">
            <CardTitle>Experience &amp; skills</CardTitle>
          </CardHeader>
          <p className="text-[14px] text-text">{mentor.experienceSummary}</p>
          <div className="flex flex-wrap gap-1.5">
            {mentor.skills.map((skill) => (
              <Badge key={skill} tone="brand">
                {skill}
              </Badge>
            ))}
          </div>
        </Card>

        <Card className="space-y-2.5 text-[14px]">
          <CardHeader className="mb-0">
            <CardTitle>Format, availability &amp; pricing</CardTitle>
          </CardHeader>
          <p>
            <strong>Format &amp; Location:</strong> {MODE_LABELS[mentor.serviceFormat]}{" "}
            &bull; {mentor.cityRegion}
          </p>
          <p>
            <strong>Pricing:</strong> {mentor.pricingSummary}
          </p>
          <p>
            <strong>Availability:</strong> {mentor.availabilitySummary}
          </p>
          <p>
            <strong>Response expectations:</strong> {mentor.responseExpectation}
          </p>
        </Card>
      </div>

      {/* Guardian-mediated guidance request */}
      <Card className="space-y-4 border-brand-100 bg-brand-100/20">
        <CardHeader className="mb-0">
          <CardTitle>Request guardian-approved guidance</CardTitle>
          <CardDescription>
            Requests go to your linked parent or guardian first. Only after guardian
            approval can the mentor send a platform-mediated response visible to your
            guardian.
          </CardDescription>
        </CardHeader>

        {!isAuthenticated ? (
          <Link
            href={`/login?next=${encodeURIComponent(`/mentors/${mentor.id}`)}`}
            className="inline-flex min-h-[44px] items-center rounded-control bg-brand-900 px-4 text-[14px] font-semibold text-white hover:bg-brand-700"
          >
            Sign in to request guidance
          </Link>
        ) : (
          <form onSubmit={handleRequestSubmit} className="space-y-3">
            {reqErr ? <Alert tone="danger">{reqErr}</Alert> : null}
            {reqMsg ? <Alert tone="success">{reqMsg}</Alert> : null}

            <div className="space-y-1.5">
              <label
                htmlFor="mentor-req-topic"
                className="block text-[14px] font-semibold text-text"
              >
                Topic
              </label>
              <Input
                id="mentor-req-topic"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="e.g., Beginner football footwork routines for Grade 6"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="mentor-req-msg"
                className="block text-[14px] font-semibold text-text"
              >
                What would you like help understanding?
              </label>
              <textarea
                id="mentor-req-msg"
                rows={3}
                maxLength={600}
                value={studentMessage}
                onChange={(e) => setStudentMessage(e.target.value)}
                placeholder="Do not include phone numbers or home addresses."
                className="w-full rounded-control border border-border bg-surface px-3 py-2 text-[14px] text-text"
              />
            </div>

            <Button type="submit" isLoading={reqBusy}>
              <Send className="h-4 w-4" aria-hidden="true" />
              Send to guardian for approval
            </Button>
          </form>
        )}
      </Card>

      {/* Report & Block Controls */}
      {isAuthenticated ? (
        <Card className="space-y-4">
          <CardHeader className="mb-0">
            <CardTitle className="flex items-center gap-2">
              <Flag className="h-5 w-5 text-danger" aria-hidden="true" />
              <span>Safety controls: Report or block</span>
            </CardTitle>
            <CardDescription>
              Blocking immediately hides this mentor from your view and prevents further
              requests.
            </CardDescription>
          </CardHeader>

          {safetyErr ? <Alert tone="danger">{safetyErr}</Alert> : null}
          {safetyMsg ? <Alert tone="success">{safetyMsg}</Alert> : null}

          <form onSubmit={handleReport} className="space-y-3">
            <Select
              aria-label="Report reason"
              value={reportCategory}
              onChange={(e) =>
                setReportCategory(
                  e.target.value as (typeof REPORT_REASON_CATEGORIES)[number]
                )
              }
            >
              {REPORT_REASON_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {REPORT_REASON_LABELS[c]}
                </option>
              ))}
            </Select>
            <textarea
              rows={2}
              value={reportDetails}
              onChange={(e) => setReportDetails(e.target.value)}
              placeholder="Describe your concern (min 10 characters)..."
              className="w-full rounded-control border border-border bg-surface px-3 py-2 text-[14px] text-text"
            />
            <div className="flex flex-wrap gap-2">
              <Button
                type="submit"
                variant="secondary"
                isLoading={safetyBusy}
                disabled={reportDetails.trim().length < 10}
              >
                Report profile
              </Button>
              <Button
                type="button"
                variant="destructive"
                isLoading={safetyBusy}
                onClick={handleBlock}
              >
                <Ban className="h-4 w-4" aria-hidden="true" />
                Block mentor
              </Button>
            </div>
          </form>
        </Card>
      ) : null}
    </div>
  );
}
