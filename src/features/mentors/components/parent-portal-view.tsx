"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, ShieldCheck, UserPlus, XCircle } from "lucide-react";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { MENTOR_REQUEST_STATUS_LABELS } from "@/features/mentors/schemas";
import type { AppErrorResponse } from "@/lib/errors/app-error";
import type { LinkedChildSummary, MentorRequestRecord } from "@/types/domain";

export function ParentPortalView({
  initialChildren,
  initialRequests,
}: {
  initialChildren: LinkedChildSummary[];
  initialRequests: MentorRequestRecord[];
}) {
  const router = useRouter();
  const [children, setChildren] = React.useState(initialChildren);
  const [requests, setRequests] = React.useState(initialRequests);
  const [studentEmail, setStudentEmail] = React.useState("");
  const [grantConsent, setGrantConsent] = React.useState(true);
  const [linkBusy, setLinkBusy] = React.useState(false);
  const [msg, setMsg] = React.useState<string | null>(null);
  const [err, setErr] = React.useState<string | null>(null);
  const [notesByReq, setNotesByReq] = React.useState<Record<string, string>>({});
  const [reqBusyId, setReqBusyId] = React.useState<string | null>(null);

  async function handleLinkChild(e: React.FormEvent) {
    e.preventDefault();
    setLinkBusy(true);
    setMsg(null);
    setErr(null);
    try {
      const response = await fetch("/api/parent/children", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          studentEmail,
          relationship: "parent_guardian",
          grantConsent,
        }),
      });
      const payload = (await response.json()) as AppErrorResponse;
      if (!response.ok) {
        setErr(payload.error?.message ?? "Could not link child account.");
        return;
      }
      setStudentEmail("");
      setMsg("Child profile linked and consent recorded.");
      router.refresh();
    } catch {
      setErr("Network error while linking child profile.");
    } finally {
      setLinkBusy(false);
    }
  }

  async function handleConsentToggle(child: LinkedChildSummary) {
    setErr(null);
    setMsg(null);
    try {
      const next = !child.consentGranted;
      const response = await fetch("/api/parent/consent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          studentAccountId: child.studentAccountId,
          grantConsent: next,
        }),
      });
      if (!response.ok) {
        const payload = (await response.json()) as AppErrorResponse;
        setErr(payload.error?.message ?? "Could not update consent.");
        return;
      }
      setChildren((prev) =>
        prev.map((c) =>
          c.studentAccountId === child.studentAccountId
            ? { ...c, consentGranted: next }
            : c
        )
      );
      setMsg(next ? "Consent granted." : "Consent withdrawn.");
    } catch {
      setErr("Network error while updating consent.");
    }
  }

  async function handleDecision(
    requestId: string,
    decision: "approve" | "decline" | "request_info"
  ) {
    setReqBusyId(requestId);
    setErr(null);
    setMsg(null);
    try {
      const response = await fetch(`/api/parent/mentor-requests/${requestId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          decision,
          guardianNote: notesByReq[requestId] ?? "",
        }),
      });
      const payload = (await response.json()) as AppErrorResponse & {
        request?: MentorRequestRecord;
      };
      if (!response.ok || !payload.request) {
        setErr(payload.error?.message ?? "Could not save decision.");
        return;
      }
      setRequests((prev) =>
        prev.map((r) => (r.id === requestId ? payload.request! : r))
      );
      setMsg("Mentor request decision recorded.");
      router.refresh();
    } catch {
      setErr("Network error while saving decision.");
    } finally {
      setReqBusyId(null);
    }
  }

  return (
    <div className="space-y-8">
      {err ? <Alert tone="danger">{err}</Alert> : null}
      {msg ? <Alert tone="success">{msg}</Alert> : null}

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="space-y-4">
          <CardHeader className="mb-0">
            <CardTitle className="flex items-center gap-2">
              <UserPlus className="h-5 w-5 text-brand-700" aria-hidden="true" />
              <span>Link a student account</span>
            </CardTitle>
            <CardDescription>
              Connect your child&apos;s student account to manage consent and approve
              mentor guidance requests.
            </CardDescription>
          </CardHeader>

          <form onSubmit={handleLinkChild} className="space-y-3">
            <div className="space-y-1.5">
              <label
                htmlFor="child-email"
                className="block text-[14px] font-semibold text-text"
              >
                Student username
              </label>
              <Input
                id="child-email"
                type="text"
                value={studentEmail}
                onChange={(e) => setStudentEmail(e.target.value)}
                placeholder="e.g., aarav_01"
              />
            </div>

            <label className="flex min-h-[44px] cursor-pointer items-center gap-2 text-[14px] text-text">
              <input
                type="checkbox"
                checked={grantConsent}
                onChange={(e) => setGrantConsent(e.target.checked)}
                className="h-4 w-4 rounded border-border text-brand-900"
              />
              <span>Grant guardian consent for supervised exploration &amp; mentor requests</span>
            </label>

            <Button type="submit" isLoading={linkBusy}>
              Link student account
            </Button>
          </form>
        </Card>

        <Card className="space-y-4">
          <CardHeader className="mb-0">
            <CardTitle className="flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-brand-700" aria-hidden="true" />
              <span>Linked children &amp; consent</span>
            </CardTitle>
          </CardHeader>

          {children.length === 0 ? (
            <p className="text-[14px] text-text-muted">No child accounts linked yet.</p>
          ) : (
            <ul className="space-y-3">
              {children.map((child) => (
                <li
                  key={child.linkId}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-control border border-border bg-background p-3"
                >
                  <div>
                    <p className="font-semibold text-text">{child.studentDisplayName}</p>
                    <Badge tone={child.consentGranted ? "success" : "warning"}>
                      {child.consentGranted ? "Consent granted" : "Consent withdrawn"}
                    </Badge>
                  </div>
                  <Button
                    variant="secondary"
                    onClick={() => handleConsentToggle(child)}
                  >
                    {child.consentGranted ? "Withdraw consent" : "Grant consent"}
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <Card className="space-y-4">
        <CardHeader className="mb-0">
          <CardTitle>Guardian mentor approvals</CardTitle>
          <CardDescription>
            Review mentor guidance requests from linked students. Mentors cannot see or
            respond to requests until you approve.
          </CardDescription>
        </CardHeader>

        {requests.length === 0 ? (
          <p className="text-[14px] text-text-muted">
            No mentor guidance requests to review yet.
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
                {req.mentorResponseNote ? (
                  <Alert tone="success" title="Mentor response (guardian-visible)">
                    {req.mentorResponseNote}
                  </Alert>
                ) : null}

                {req.status === "pending_guardian_approval" ||
                req.status === "needs_student_info" ? (
                  <div className="space-y-2 border-t border-border pt-3">
                    <Input
                      aria-label="Optional note for student or mentor"
                      placeholder="Optional guardian note..."
                      value={notesByReq[req.id] ?? ""}
                      onChange={(e) =>
                        setNotesByReq((prev) => ({
                          ...prev,
                          [req.id]: e.target.value,
                        }))
                      }
                    />
                    <div className="flex flex-wrap gap-2">
                      <Button
                        isLoading={reqBusyId === req.id}
                        onClick={() => handleDecision(req.id, "approve")}
                      >
                        <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                        Approve supervised contact
                      </Button>
                      <Button
                        variant="secondary"
                        isLoading={reqBusyId === req.id}
                        onClick={() => handleDecision(req.id, "request_info")}
                      >
                        Ask for more info
                      </Button>
                      <Button
                        variant="destructive"
                        isLoading={reqBusyId === req.id}
                        onClick={() => handleDecision(req.id, "decline")}
                      >
                        <XCircle className="h-4 w-4" aria-hidden="true" />
                        Decline
                      </Button>
                    </div>
                  </div>
                ) : null}
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
