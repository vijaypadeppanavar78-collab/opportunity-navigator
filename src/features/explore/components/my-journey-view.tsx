"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Compass, Trash2 } from "lucide-react";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select } from "@/components/ui/input";
import {
  EXPLORATION_GOALS,
  EXPLORATION_GOAL_LABELS,
} from "@/features/explore/schemas";
import type { AppErrorResponse } from "@/lib/errors/app-error";
import type { ExplorationGoal, FollowedInterestItem } from "@/types/domain";

export function MyJourneyView({
  initialInterests,
}: {
  initialInterests: FollowedInterestItem[];
}) {
  const router = useRouter();
  const [interests, setInterests] = React.useState(initialInterests);
  const [busyId, setBusyId] = React.useState<string | null>(null);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);

  async function handleGoalChange(item: FollowedInterestItem, goal: ExplorationGoal) {
    setBusyId(item.interestId);
    setErrorMsg(null);
    try {
      const response = await fetch(`/api/student/interests/${item.interestId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          explorationGoal: goal,
          alertsEnabled: item.alertsEnabled,
        }),
      });
      if (!response.ok) {
        const err = (await response.json()) as AppErrorResponse;
        setErrorMsg(err.error?.message ?? "Could not update interest goal.");
        return;
      }
      setInterests((prev) =>
        prev.map((row) =>
          row.interestId === item.interestId
            ? { ...row, explorationGoal: goal }
            : row
        )
      );
      router.refresh();
    } catch {
      setErrorMsg("Network error while updating your interest.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleRemove(interestId: string) {
    setBusyId(interestId);
    setErrorMsg(null);
    try {
      const response = await fetch(`/api/student/interests/${interestId}`, {
        method: "DELETE",
      });
      if (!response.ok) {
        const err = (await response.json()) as AppErrorResponse;
        setErrorMsg(err.error?.message ?? "Could not remove interest.");
        return;
      }
      setInterests((prev) => prev.filter((row) => row.interestId !== interestId));
      router.refresh();
    } catch {
      setErrorMsg("Network error while removing interest.");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-[28px] font-bold text-brand-900 sm:text-[32px]">
            My Journey
          </h1>
          <p className="text-[15px] text-text-muted">
            Your saved interests are private to your account (and linked guardian when enabled).
            Change or pause interests anytime.
          </p>
        </div>
        <Link
          href="/explore"
          className="inline-flex min-h-[44px] items-center gap-2 rounded-control bg-brand-900 px-4 text-[14px] font-semibold text-white hover:bg-brand-700"
        >
          <Compass className="h-4 w-4" aria-hidden="true" />
          Explore more fields
        </Link>
      </div>

      {errorMsg ? <Alert tone="danger">{errorMsg}</Alert> : null}

      {interests.length === 0 ? (
        <Card className="space-y-3 py-10 text-center">
          <CardTitle>You have not followed any interests yet</CardTitle>
          <CardDescription>
            Browse broad fields in Explore and save ones you want to try.
          </CardDescription>
          <div className="pt-2">
            <Link
              href="/explore"
              className="inline-flex min-h-[44px] items-center rounded-control bg-brand-900 px-5 text-[14px] font-semibold text-white hover:bg-brand-700"
            >
              Browse Explore
            </Link>
          </div>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {interests.map((item) => (
            <Card key={item.id} className="space-y-4">
              <CardHeader className="mb-0">
                <div className="flex items-center justify-between gap-2">
                  <Badge tone="brand">{item.categoryName}</Badge>
                  <Badge tone="info">
                    {EXPLORATION_GOAL_LABELS[item.explorationGoal]}
                  </Badge>
                </div>
                <CardTitle className="pt-2">{item.name}</CardTitle>
                <CardDescription>{item.shortSummary}</CardDescription>
              </CardHeader>

              <div className="space-y-1.5">
                <label
                  htmlFor={`goal-${item.interestId}`}
                  className="block text-[13px] font-semibold text-text"
                >
                  Exploration focus
                </label>
                <Select
                  id={`goal-${item.interestId}`}
                  value={item.explorationGoal}
                  disabled={busyId === item.interestId}
                  onChange={(e) =>
                    handleGoalChange(item, e.target.value as ExplorationGoal)
                  }
                >
                  {EXPLORATION_GOALS.map((g) => (
                    <option key={g} value={g}>
                      {EXPLORATION_GOAL_LABELS[g]}
                    </option>
                  ))}
                </Select>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
                <Link
                  href={`/explore/${item.slug}`}
                  className="inline-flex min-h-[44px] items-center gap-1.5 text-[14px] font-semibold text-brand-700 hover:underline"
                >
                  <span>Open field guide</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Button
                  variant="ghost"
                  isLoading={busyId === item.interestId}
                  onClick={() => handleRemove(item.interestId)}
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                  Remove
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
