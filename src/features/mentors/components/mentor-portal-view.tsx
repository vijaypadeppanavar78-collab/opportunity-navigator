"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { ShieldCheck } from "lucide-react";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Select } from "@/components/ui/input";
import {
  MENTOR_PRICING_TYPES,
  MENTOR_REQUEST_STATUS_LABELS,
  PRICING_TYPE_LABELS,
} from "@/features/mentors/schemas";
import { MODE_LABELS, OPPORTUNITY_MODES } from "@/features/opportunities/schemas";
import type { AppErrorResponse } from "@/lib/errors/app-error";
import type {
  MentorPricingType,
  MentorPublicProfile,
  MentorRequestRecord,
  OpportunityMode,
} from "@/types/domain";

export function MentorPortalView({
  initialProfile,
  initialRequests,
}: {
  initialProfile: MentorPublicProfile | null;
  initialRequests: MentorRequestRecord[];
}) {
  const router = useRouter();
  const [profile, setProfile] = React.useState(initialProfile);
  const [requests, setRequests] = React.useState(initialRequests);

  const [displayName, setDisplayName] = React.useState(
    initialProfile?.displayName ?? ""
  );
  const [headline, setHeadline] = React.useState(initialProfile?.headline ?? "");
  const [bio, setBio] = React.useState(initialProfile?.bio ?? "");
  const [skillsText, setSkillsText] = React.useState(
    initialProfile?.skills.join(", ") ?? ""
  );
  const [experienceSummary, setExperienceSummary] = React.useState(
    initialProfile?.experienceSummary ?? ""
  );
  const [serviceFormat, setServiceFormat] = React.useState<OpportunityMode>(
    initialProfile?.serviceFormat ?? "online"
  );
  const [cityRegion, setCityRegion] = React.useState(
    initialProfile?.cityRegion ?? "Online / India"
  );
  const [pricingType, setPricingType] = React.useState<MentorPricingType>(
    initialProfile?.pricingType ?? "free"
  );
  const [pricingSummary, setPricingSummary] = React.useState(
    initialProfile?.pricingSummary ?? "Free introductory guidance"
  );
  const [availabilitySummary, setAvailabilitySummary] = React.useState(
    initialProfile?.availabilitySummary ?? "Weekends 4–6 PM IST"
  );
  const [responseExpectation, setResponseExpectation] = React.useState(
    initialProfile?.responseExpectation ?? "Typically replies within 3–5 days"
  );
  const [credentialTitle, setCredentialTitle] = React.useState("");
  const [credentialIssuer, setCredentialIssuer] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const [msg, setMsg] = React.useState<string | null>(null);
  const [err, setErr] = React.useState<string | null>(null);

  const [replyNotes, setReplyNotes] = React.useState<Record<string, string>>({});
  const [replyBusyId, setReplyBusyId] = React.useState<string | null>(null);

  async function handleSubmitProfile(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    setErr(null);
    try {
      const skills = skillsText
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);

      const response = await fetch("/api/mentor/profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          displayName,
          headline,
          bio,
          skills,
          experienceSummary,
          serviceFormat,
          cityRegion,
          pricingType,
          pricingSummary,
          availabilitySummary,
          responseExpectation,
          credentialTitle,
          credentialIssuer,
        }),
      });
      const payload = (await response.json()) as AppErrorResponse & {
        profile?: MentorPublicProfile;
      };
      if (!response.ok || !payload.profile) {
        setErr(payload.error?.message ?? "Could not save profile.");
        return;
      }
      setProfile(payload.profile);
      setMsg(
        "Profile submitted for staff verification. Profiles remain hidden from students until verified by an administrator."
      );
      router.refresh();
    } catch {
      setErr("Network error while saving profile.");
    } finally {
      setBusy(false);
    }
  }

  async function handleRespond(requestId: string) {
    setReplyBusyId(requestId);
    setErr(null);
    setMsg(null);
    try {
      const response = await fetch(`/api/mentor/requests/${requestId}/respond`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          decision: "respond",
          mentorResponseNote: replyNotes[requestId] ?? "",
        }),
      });
      const payload = (await response.json()) as AppErrorResponse & {
        request?: MentorRequestRecord;
      };
      if (!response.ok || !payload.request) {
        setErr(payload.error?.message ?? "Could not send response.");
        return;
      }
      setRequests((prev) =>
        prev.map((r) => (r.id === requestId ? payload.request! : r))
      );
      setMsg("Supervised response sent to both student and guardian.");
    } catch {
      setErr("Network error while sending response.");
    } finally {
      setReplyBusyId(null);
    }
  }

  return (
    <div className="space-y-8">
      {err ? <Alert tone="danger">{err}</Alert> : null}
      {msg ? <Alert tone="success">{msg}</Alert> : null}

      <Card className="space-y-4">
        <CardHeader className="mb-0">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle>Mentor &amp; Provider Application</CardTitle>
            <Badge
              tone={
                profile?.verificationStatus === "verified" ? "success" : "warning"
              }
            >
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              {profile?.verificationStatus ?? "not_submitted"}
            </Badge>
          </div>
          <CardDescription>
            Staff review is required before your profile appears in the student-facing
            directory. Providers cannot self-award a verified badge.
          </CardDescription>
        </CardHeader>

        <form onSubmit={handleSubmitProfile} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label
                htmlFor="mp-name"
                className="block text-[14px] font-semibold text-text"
              >
                Public display name
              </label>
              <Input
                id="mp-name"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="mp-headline"
                className="block text-[14px] font-semibold text-text"
              >
                Headline
              </label>
              <Input
                id="mp-headline"
                value={headline}
                onChange={(e) => setHeadline(e.target.value)}
                placeholder="e.g., Grassroots Football Coach & Youth Educator"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="mp-bio"
              className="block text-[14px] font-semibold text-text"
            >
              About your teaching &amp; guidance approach
            </label>
            <textarea
              id="mp-bio"
              rows={3}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              className="w-full rounded-control border border-border bg-surface px-3 py-2 text-[14px] text-text"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label
                htmlFor="mp-skills"
                className="block text-[14px] font-semibold text-text"
              >
                Skills (comma separated)
              </label>
              <Input
                id="mp-skills"
                value={skillsText}
                onChange={(e) => setSkillsText(e.target.value)}
                placeholder="Football, Warm-ups, Youth Coaching"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="mp-exp"
                className="block text-[14px] font-semibold text-text"
              >
                Experience summary
              </label>
              <Input
                id="mp-exp"
                value={experienceSummary}
                onChange={(e) => setExperienceSummary(e.target.value)}
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-1.5">
              <label
                htmlFor="mp-format"
                className="block text-[14px] font-semibold text-text"
              >
                Service format
              </label>
              <Select
                id="mp-format"
                value={serviceFormat}
                onChange={(e) => setServiceFormat(e.target.value as OpportunityMode)}
              >
                {OPPORTUNITY_MODES.map((m) => (
                  <option key={m} value={m}>
                    {MODE_LABELS[m]}
                  </option>
                ))}
              </Select>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="mp-city"
                className="block text-[14px] font-semibold text-text"
              >
                Location / Region
              </label>
              <Input
                id="mp-city"
                value={cityRegion}
                onChange={(e) => setCityRegion(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="mp-pricing-type"
                className="block text-[14px] font-semibold text-text"
              >
                Pricing type
              </label>
              <Select
                id="mp-pricing-type"
                value={pricingType}
                onChange={(e) => setPricingType(e.target.value as MentorPricingType)}
              >
                {MENTOR_PRICING_TYPES.map((p) => (
                  <option key={p} value={p}>
                    {PRICING_TYPE_LABELS[p]}
                  </option>
                ))}
              </Select>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-1.5">
              <label
                htmlFor="mp-pricing"
                className="block text-[14px] font-semibold text-text"
              >
                Pricing details
              </label>
              <Input
                id="mp-pricing"
                value={pricingSummary}
                onChange={(e) => setPricingSummary(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <label
                htmlFor="mp-avail"
                className="block text-[14px] font-semibold text-text"
              >
                Availability
              </label>
              <Input
                id="mp-avail"
                value={availabilitySummary}
                onChange={(e) => setAvailabilitySummary(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <label
                htmlFor="mp-resp"
                className="block text-[14px] font-semibold text-text"
              >
                Response expectation
              </label>
              <Input
                id="mp-resp"
                value={responseExpectation}
                onChange={(e) => setResponseExpectation(e.target.value)}
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label
                htmlFor="mp-cred-title"
                className="block text-[14px] font-semibold text-text"
              >
                Credential title (optional)
              </label>
              <Input
                id="mp-cred-title"
                value={credentialTitle}
                onChange={(e) => setCredentialTitle(e.target.value)}
                placeholder="e.g., AIFF D-License Coaching Certificate"
              />
            </div>
            <div className="space-y-1.5">
              <label
                htmlFor="mp-cred-issuer"
                className="block text-[14px] font-semibold text-text"
              >
                Issuing organization (optional)
              </label>
              <Input
                id="mp-cred-issuer"
                value={credentialIssuer}
                onChange={(e) => setCredentialIssuer(e.target.value)}
              />
            </div>
          </div>

          <Button type="submit" isLoading={busy}>
            Submit for verification
          </Button>
        </form>
      </Card>

      <Card className="space-y-4">
        <CardHeader className="mb-0">
          <CardTitle>Guardian-approved guidance requests</CardTitle>
          <CardDescription>
            Only requests approved by the student&apos;s parent or guardian appear here. All
            responses are logged and visible to the guardian.
          </CardDescription>
        </CardHeader>

        {requests.length === 0 ? (
          <p className="text-[14px] text-text-muted">
            No guardian-approved guidance requests right now.
          </p>
        ) : (
          <div className="space-y-4">
            {requests.map((req) => (
              <div
                key={req.id}
                className="space-y-3 rounded-control border border-border bg-background p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-semibold text-brand-900">{req.topic}</p>
                  <Badge tone="info">
                    {MENTOR_REQUEST_STATUS_LABELS[req.status] ?? req.status}
                  </Badge>
                </div>
                <p className="text-[14px] text-text">{req.studentMessage}</p>
                {req.guardianNote ? (
                  <p className="text-[13px] text-brand-700">
                    <strong>Guardian note:</strong> {req.guardianNote}
                  </p>
                ) : null}

                {req.status === "guardian_approved" ? (
                  <div className="space-y-2 border-t border-border pt-3">
                    <textarea
                      rows={2}
                      value={replyNotes[req.id] ?? ""}
                      onChange={(e) =>
                        setReplyNotes((prev) => ({
                          ...prev,
                          [req.id]: e.target.value,
                        }))
                      }
                      placeholder="Write a supervised guidance response (visible to guardian & student)..."
                      className="w-full rounded-control border border-border bg-surface px-3 py-2 text-[14px] text-text"
                    />
                    <Button
                      isLoading={replyBusyId === req.id}
                      disabled={(replyNotes[req.id] ?? "").trim().length < 10}
                      onClick={() => handleRespond(req.id)}
                    >
                      Send supervised response
                    </Button>
                  </div>
                ) : req.mentorResponseNote ? (
                  <Alert tone="success" title="Your sent response">
                    {req.mentorResponseNote}
                  </Alert>
                ) : null}
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
