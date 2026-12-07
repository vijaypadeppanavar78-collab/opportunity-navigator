"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CheckCircle2, Heart, Trash2 } from "lucide-react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select } from "@/components/ui/input";
import {
  EXPLORATION_GOALS,
  EXPLORATION_GOAL_LABELS,
} from "@/features/explore/schemas";
import type { AppErrorResponse } from "@/lib/errors/app-error";
import type { ExplorationGoal, FollowedInterestItem } from "@/types/domain";

export function FollowInterestControl({
  interestId,
  interestSlug,
  interestName,
  isAuthenticated,
  initialFollowed,
}: {
  interestId: string;
  interestSlug: string;
  interestName: string;
  isAuthenticated: boolean;
  initialFollowed: FollowedInterestItem | null;
}) {
  const router = useRouter();
  const [followed, setFollowed] = React.useState<FollowedInterestItem | null>(
    initialFollowed
  );
  const [goal, setGoal] = React.useState<ExplorationGoal>(
    initialFollowed?.explorationGoal ?? "exploring"
  );
  const [alertsEnabled, setAlertsEnabled] = React.useState<boolean>(
    initialFollowed?.alertsEnabled ?? true
  );
  const [isPending, setIsPending] = React.useState(false);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);
  const [statusMsg, setStatusMsg] = React.useState<string | null>(null);

  if (!isAuthenticated) {
    return (
      <Card className="border-brand-100 bg-brand-100/30">
        <CardHeader>
          <CardTitle>Save {interestName} to your journey</CardTitle>
          <CardDescription>
            Sign in to follow interests, track activities, and revisit them anytime.
          </CardDescription>
        </CardHeader>
        <div className="flex flex-wrap gap-2">
          <Link
            href={`/login?next=${encodeURIComponent(`/explore/${interestSlug}`)}`}
            className="inline-flex min-h-[44px] items-center rounded-control bg-brand-900 px-4 text-[14px] font-semibold text-white hover:bg-brand-700"
          >
            Sign in to follow
          </Link>
          <Link
            href="/signup"
            className="inline-flex min-h-[44px] items-center rounded-control border border-border bg-surface px-4 text-[14px] font-semibold text-brand-900 hover:bg-surface-muted"
          >
            Create account
          </Link>
        </div>
      </Card>
    );
  }

  async function handleSave() {
    setIsPending(true);
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      const endpoint = followed
        ? `/api/student/interests/${interestId}`
        : "/api/student/interests";
      const method = followed ? "PATCH" : "POST";
      const body = followed
        ? { explorationGoal: goal, alertsEnabled }
        : { interestId, explorationGoal: goal, alertsEnabled };

      const response = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      const payload = (await response.json()) as
        | { record?: { id: string; exploration_goal: ExplorationGoal; alerts_enabled: boolean; updated_at: string } }
        | AppErrorResponse;

      if (!response.ok || !("record" in payload) || !payload.record) {
        const errPayload = payload as AppErrorResponse;
        setErrorMsg(
          errPayload.error?.message ?? "Could not save your interest right now."
        );
        return;
      }

      setFollowed({
        id: payload.record.id,
        interestId,
        slug: interestSlug,
        name: interestName,
        categoryName: followed?.categoryName ?? "",
        shortSummary: followed?.shortSummary ?? "",
        explorationGoal: payload.record.exploration_goal,
        alertsEnabled: payload.record.alerts_enabled,
        updatedAt: payload.record.updated_at,
      });
      setStatusMsg(
        followed
          ? "Updated how you want to explore this interest."
          : "Saved to your followed interests!"
      );
      router.refresh();
    } catch {
      setErrorMsg("Network error while saving your interest.");
    } finally {
      setIsPending(false);
    }
  }

  async function handleUnfollow() {
    setIsPending(true);
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      const response = await fetch(`/api/student/interests/${interestId}`, {
        method: "DELETE",
      });
      if (!response.ok) {
        const errPayload = (await response.json()) as AppErrorResponse;
        setErrorMsg(errPayload.error?.message ?? "Could not remove this interest.");
        return;
      }
      setFollowed(null);
      setStatusMsg("Removed from your followed interests.");
      router.refresh();
    } catch {
      setErrorMsg("Network error while removing this interest.");
    } finally {
      setIsPending(false);
    }
  }

  return (
    <Card className="space-y-4 border-brand-100 bg-brand-100/20">
      <CardHeader className="mb-0">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <CardTitle className="flex items-center gap-2">
            {followed ? (
              <CheckCircle2 className="h-5 w-5 text-success" aria-hidden="true" />
            ) : (
              <Heart className="h-5 w-5 text-brand-700" aria-hidden="true" />
            )}
            <span>
              {followed
                ? `Following ${interestName}`
                : `I want to explore ${interestName}`}
            </span>
          </CardTitle>
        </div>
        <CardDescription>
          You can change your goal or unfollow anytime—exploring never locks you in.
        </CardDescription>
      </CardHeader>

      {errorMsg ? <Alert tone="danger">{errorMsg}</Alert> : null}
      {statusMsg ? <Alert tone="success">{statusMsg}</Alert> : null}

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <label
            htmlFor="exploration-goal"
            className="block text-[14px] font-semibold text-text"
          >
            How do you want to explore this?
          </label>
          <Select
            id="exploration-goal"
            value={goal}
            onChange={(e) => setGoal(e.target.value as ExplorationGoal)}
          >
            {EXPLORATION_GOALS.map((g) => (
              <option key={g} value={g}>
                {EXPLORATION_GOAL_LABELS[g]}
              </option>
            ))}
          </Select>
        </div>

        <div className="flex items-end">
          <label className="flex min-h-[44px] cursor-pointer items-center gap-2.5 text-[14px] text-text">
            <input
              type="checkbox"
              checked={alertsEnabled}
              onChange={(e) => setAlertsEnabled(e.target.checked)}
              className="h-4 w-4 rounded border-border text-brand-900 focus:ring-brand-500"
            />
            <span>Notify me when matching verified opportunities are added</span>
          </label>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <Button onClick={handleSave} isLoading={isPending}>
          {followed ? "Update preferences" : "I want to explore this"}
        </Button>
        {followed ? (
          <Button variant="ghost" onClick={handleUnfollow} isLoading={isPending}>
            <Trash2 className="h-4 w-4" aria-hidden="true" />
            Unfollow
          </Button>
        ) : null}
      </div>
    </Card>
  );
}
