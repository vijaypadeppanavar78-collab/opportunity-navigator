"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Lock,
  MessageSquare,
  Play,
  ShieldAlert,
  ShieldCheck,
  Users,
} from "lucide-react";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select } from "@/components/ui/input";
import {
  ACTIVITY_STATUS_LABELS,
  GRADE_BANDS,
  GRADE_BAND_LABELS,
} from "@/features/pathways/schemas";
import type { AppErrorResponse } from "@/lib/errors/app-error";
import type {
  ActivityStatus,
  PathwayDetail,
  ReflectionVisibility,
  RoadmapStepItem,
} from "@/types/domain";

export function RoadmapDetailView({ detail }: { detail: PathwayDetail }) {
  const router = useRouter();
  const [steps, setSteps] = React.useState<RoadmapStepItem[]>(detail.steps);
  const [busyStepId, setBusyStepId] = React.useState<string | null>(null);
  const [feedbackMsg, setFeedbackMsg] = React.useState<string | null>(null);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);

  const reviewedDate = new Date(detail.reviewedAt).toLocaleDateString("en-IN", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });

  async function handleStatusUpdate(stepId: string, nextStatus: ActivityStatus) {
    setBusyStepId(stepId);
    setFeedbackMsg(null);
    setErrorMsg(null);
    try {
      const response = await fetch("/api/roadmap-progress", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ roadmapStepId: stepId, status: nextStatus }),
      });

      if (!response.ok) {
        const err = (await response.json()) as AppErrorResponse;
        setErrorMsg(err.error?.message ?? "Could not update activity progress.");
        return;
      }

      setSteps((prev) =>
        prev.map((step) =>
          step.id === stepId ? { ...step, progressStatus: nextStatus } : step
        )
      );
      setFeedbackMsg(`Activity marked as ${ACTIVITY_STATUS_LABELS[nextStatus].toLowerCase()}.`);
      router.refresh();
    } catch {
      setErrorMsg("Network error while saving progress.");
    } finally {
      setBusyStepId(null);
    }
  }

  async function handleSaveReflection(
    stepId: string,
    note: string,
    visibility: ReflectionVisibility
  ) {
    setBusyStepId(stepId);
    setFeedbackMsg(null);
    setErrorMsg(null);
    try {
      const response = await fetch("/api/roadmap-reflections", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ roadmapStepId: stepId, note, visibility }),
      });

      if (!response.ok) {
        const err = (await response.json()) as AppErrorResponse;
        setErrorMsg(err.error?.message ?? "Could not save your reflection.");
        return;
      }

      setSteps((prev) =>
        prev.map((step) =>
          step.id === stepId
            ? { ...step, reflectionNote: note, reflectionVisibility: visibility }
            : step
        )
      );
      setFeedbackMsg(
        visibility === "private_to_student"
          ? "Reflection saved privately to your account."
          : "Reflection saved and shared with your linked guardian."
      );
      router.refresh();
    } catch {
      setErrorMsg("Network error while saving your reflection.");
    } finally {
      setBusyStepId(null);
    }
  }

  return (
    <div className="space-y-8">
      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-3">
          <Link
            href="/pathways"
            className="inline-flex min-h-[44px] items-center gap-1.5 text-[14px] font-semibold text-brand-700 hover:underline"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            All pathways
          </Link>
          <Link
            href={`/explore/${detail.interestSlug}`}
            className="inline-flex min-h-[44px] items-center gap-1.5 text-[14px] font-semibold text-brand-700 hover:underline"
          >
            <span>Field overview: {detail.interestName}</span>
          </Link>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Badge tone="brand">{detail.categoryName}</Badge>
          <Badge tone="info">Curated guidance &bull; v{detail.version}</Badge>
          <Badge tone="neutral">{GRADE_BAND_LABELS[detail.gradeBand]}</Badge>
        </div>

        <h1 className="text-[28px] font-bold leading-[1.2] text-brand-900 sm:text-[32px]">
          {detail.title}
        </h1>
        <p className="max-w-3xl text-[16px] text-text-muted">
          These age-appropriate steps are general starting guidance—never a test of talent or
          a guarantee of outcomes.
        </p>

        {/* Grade band switcher */}
        <div
          className="flex flex-wrap gap-2 pt-1"
          role="navigation"
          aria-label="Switch grade band"
        >
          {GRADE_BANDS.map((band) => {
            const active = band === detail.gradeBand;
            return (
              <Link
                key={band}
                href={`/roadmap/${detail.interestSlug}?gradeBand=${band}`}
                aria-current={active ? "page" : undefined}
                className={`inline-flex min-h-[44px] items-center rounded-full border px-4 text-[13px] font-semibold transition-colors ${
                  active
                    ? "border-brand-900 bg-brand-900 text-white"
                    : "border-border bg-surface text-text hover:bg-surface-muted"
                }`}
              >
                {GRADE_BAND_LABELS[band]}
              </Link>
            );
          })}
        </div>
      </div>

      {/* Curated overview & safety */}
      <div className="grid gap-4 lg:grid-cols-3">
        <Card>
          <CardHeader className="mb-1">
            <CardTitle>What this path involves</CardTitle>
          </CardHeader>
          <CardDescription>{detail.whatThisPathInvolves}</CardDescription>
        </Card>

        <Card>
          <CardHeader className="mb-1">
            <CardTitle>Starter practice routine</CardTitle>
          </CardHeader>
          <CardDescription>{detail.practiceRoutine}</CardDescription>
        </Card>

        <Card>
          <CardHeader className="mb-1">
            <CardTitle>Equipment &amp; cost considerations</CardTitle>
          </CardHeader>
          <CardDescription>{detail.equipmentAndCost}</CardDescription>
        </Card>
      </div>

      <Alert tone="warning" title="Safety & qualified guidance note">
        <div className="flex items-start gap-2">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-warning" aria-hidden="true" />
          <span>{detail.safetyNote}</span>
        </div>
      </Alert>

      {/* Interactive steps & reflections */}
      <section aria-labelledby="roadmap-steps-heading" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 id="roadmap-steps-heading" className="text-[22px] font-bold text-brand-900">
              Beginner steps &amp; milestones
            </h2>
            <p className="text-[14px] text-text-muted">
              Mark steps as in progress or completed, and optionally save a private reflection.
            </p>
          </div>
          <Badge tone="success">
            {steps.filter((s) => s.progressStatus === "completed").length}/{steps.length}{" "}
            completed
          </Badge>
        </div>

        {feedbackMsg ? <Alert tone="success">{feedbackMsg}</Alert> : null}
        {errorMsg ? <Alert tone="danger">{errorMsg}</Alert> : null}

        <div className="space-y-4">
          {steps.map((step) => (
            <StepCard
              key={step.id}
              step={step}
              isBusy={busyStepId === step.id}
              onStatusChange={handleStatusUpdate}
              onSaveReflection={handleSaveReflection}
            />
          ))}
        </div>
      </section>

      {/* Guardian/teacher discussion prompts */}
      {detail.guardianDiscussionPrompts.length > 0 ? (
        <Card className="space-y-3 border-brand-100 bg-brand-100/20">
          <CardHeader className="mb-0">
            <CardTitle className="flex items-center gap-2">
              <MessageSquare className="h-5 w-5 text-brand-700" aria-hidden="true" />
              <span>Questions to discuss with a guardian or teacher</span>
            </CardTitle>
            <CardDescription>
              Helpful prompts to check safety, time balance, and local support together.
            </CardDescription>
          </CardHeader>
          <ul className="list-disc space-y-1.5 pl-5 text-[14px] text-text">
            {detail.guardianDiscussionPrompts.map((prompt) => (
              <li key={prompt}>{prompt}</li>
            ))}
          </ul>
        </Card>
      ) : null}

      {/* Other related paths */}
      {detail.relatedInterests.length > 0 ? (
        <section aria-labelledby="other-paths-heading" className="space-y-3">
          <h2 id="other-paths-heading" className="text-[20px] font-bold text-brand-900">
            Other related paths
          </h2>
          <div className="grid gap-4 sm:grid-cols-2">
            {detail.relatedInterests.map((rel) => (
              <Card key={rel.id} className="flex flex-col justify-between gap-3">
                <div className="space-y-1">
                  <CardTitle>{rel.name}</CardTitle>
                  <p className="text-[13px] text-brand-700">{rel.relationshipReason}</p>
                </div>
                <Link
                  href={`/explore/${rel.slug}`}
                  className="inline-flex min-h-[44px] items-center gap-1.5 text-[14px] font-semibold text-brand-700 hover:underline"
                >
                  <span>Explore {rel.name}</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </Card>
            ))}
          </div>
        </section>
      ) : null}

      {/* Editorial source & revision history */}
      <Card className="space-y-3 bg-surface-muted/60">
        <div className="flex flex-col gap-2 text-[13px] text-text-muted sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2">
            <BookOpen className="h-4 w-4 text-brand-700" aria-hidden="true" />
            <span>
              <strong>Reviewed by:</strong> {detail.editorName} &bull;{" "}
              <strong>Source:</strong> {detail.sourceReference}
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <ShieldCheck className="h-4 w-4 text-success" aria-hidden="true" />
            <span>Last reviewed: {reviewedDate}</span>
          </div>
        </div>

        {detail.revisions.length > 0 ? (
          <div className="border-t border-border pt-2">
            <p className="text-[12px] font-semibold text-text">Revision history</p>
            <ul className="mt-1 space-y-1 text-[12px] text-text-muted">
              {detail.revisions.map((rev) => (
                <li key={rev.id}>
                  v{rev.version} &mdash; {rev.changeSummary} ({rev.editorName})
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </Card>
    </div>
  );
}

function StepCard({
  step,
  isBusy,
  onStatusChange,
  onSaveReflection,
}: {
  step: RoadmapStepItem;
  isBusy: boolean;
  onStatusChange: (stepId: string, nextStatus: ActivityStatus) => Promise<void>;
  onSaveReflection: (
    stepId: string,
    note: string,
    visibility: ReflectionVisibility
  ) => Promise<void>;
}) {
  const [note, setNote] = React.useState(step.reflectionNote);
  const [visibility, setVisibility] = React.useState<ReflectionVisibility>(
    step.reflectionVisibility
  );

  return (
    <Card className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <Badge
              tone={
                step.progressStatus === "completed"
                  ? "success"
                  : step.progressStatus === "in_progress"
                    ? "info"
                    : "neutral"
              }
            >
              {ACTIVITY_STATUS_LABELS[step.progressStatus]}
            </Badge>
            <Badge tone="neutral">{step.estimatedTime}</Badge>
            <Badge tone="brand">Milestone: {step.milestoneLabel}</Badge>
          </div>
          <h3 className="pt-1 text-[18px] font-semibold text-brand-900">{step.title}</h3>
        </div>
      </div>

      <div className="space-y-2 text-[14px]">
        <p className="text-text">
          <strong>Learning goal:</strong> {step.learningGoal}
        </p>
        <p className="text-text-muted">{step.activityDescription}</p>
      </div>

      <div className="flex flex-wrap gap-2">
        {step.progressStatus !== "in_progress" ? (
          <Button
            variant="secondary"
            isLoading={isBusy}
            onClick={() => onStatusChange(step.id, "in_progress")}
          >
            <Play className="h-4 w-4" aria-hidden="true" />
            Mark in progress
          </Button>
        ) : null}

        {step.progressStatus !== "completed" ? (
          <Button
            isLoading={isBusy}
            onClick={() => onStatusChange(step.id, "completed")}
          >
            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            Mark complete
          </Button>
        ) : (
          <Button
            variant="ghost"
            isLoading={isBusy}
            onClick={() => onStatusChange(step.id, "not_started")}
          >
            Reset status
          </Button>
        )}
      </div>

      <div className="space-y-2 border-t border-border pt-3">
        <label
          htmlFor={`reflection-${step.id}`}
          className="block text-[13px] font-semibold text-text"
        >
          Reflection note (optional)
        </label>
        <textarea
          id={`reflection-${step.id}`}
          rows={2}
          maxLength={800}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="What did you try, enjoy, or want to ask next?"
          className="w-full rounded-control border border-border bg-surface px-3 py-2 text-[14px] text-text placeholder:text-text-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
        />

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2">
            {visibility === "private_to_student" ? (
              <Lock className="h-4 w-4 text-text-muted" aria-hidden="true" />
            ) : (
              <Users className="h-4 w-4 text-brand-700" aria-hidden="true" />
            )}
            <Select
              aria-label={`Privacy for ${step.title} reflection`}
              value={visibility}
              onChange={(e) => setVisibility(e.target.value as ReflectionVisibility)}
              className="sm:w-64"
            >
              <option value="private_to_student">Private to me only</option>
              <option value="shared_with_guardian">Share with my linked guardian</option>
            </Select>
          </div>

          <Button
            variant="secondary"
            isLoading={isBusy}
            disabled={note.trim().length === 0}
            onClick={() => onSaveReflection(step.id, note.trim(), visibility)}
          >
            Save reflection
          </Button>
        </div>
      </div>
    </Card>
  );
}
