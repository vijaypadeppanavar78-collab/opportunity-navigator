"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowRight,
  Bell,
  Bookmark,
  CheckCircle2,
  Circle,
  Compass,
  Map as MapIcon,
  RefreshCw,
  Route,
  Sparkles,
  User,
} from "lucide-react";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ROLE_LABELS } from "@/lib/auth/permissions";
import { EXPLORATION_GOAL_LABELS } from "@/features/explore/schemas";
import { GRADE_BAND_LABELS } from "@/features/pathways/schemas";
import { SAVED_STATUS_LABELS } from "@/features/opportunities/schemas";
import type { StudentDashboardData } from "@/types/domain";

export function StudentDashboard({
  initialData,
}: {
  initialData: StudentDashboardData;
}) {
  const [data, setData] = React.useState<StudentDashboardData>(initialData);
  const [isRetrying, setIsRetrying] = React.useState(false);
  const [retryError, setRetryError] = React.useState<string | null>(null);

  async function handleRetryNotifications() {
    setIsRetrying(true);
    setRetryError(null);
    try {
      const response = await fetch("/api/dashboard", { cache: "no-store" });
      if (!response.ok) {
        setRetryError("Still unable to refresh notifications. Please try again later.");
        return;
      }
      const refreshed = (await response.json()) as StudentDashboardData;
      setData(refreshed);
    } catch {
      setRetryError("Network error while refreshing. Your other sections remain available.");
    } finally {
      setIsRetrying(false);
    }
  }

  return (
    <div className="space-y-8">
      {/* 1. Welcome section */}
      <section aria-labelledby="welcome-heading">
        <Card className="border-brand-100 bg-surface">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone="brand">{ROLE_LABELS[data.student.role]}</Badge>
                <Badge tone="success">Account active</Badge>
              </div>
              <h1
                id="welcome-heading"
                className="text-[28px] font-bold leading-[1.2] text-brand-900 sm:text-[32px]"
              >
                Welcome, {data.student.displayName}
              </h1>
              <p className="max-w-2xl text-[16px] text-text-muted">
                This is your starting point to discover fields you enjoy, track activities,
                and keep opportunities organized at your own pace.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Link
                href="/profile"
                className="inline-flex min-h-[44px] items-center gap-2 rounded-control border border-border bg-surface px-4 text-[14px] font-semibold text-brand-900 hover:bg-surface-muted"
              >
                <User className="h-4 w-4" aria-hidden="true" />
                Account &amp; Privacy
              </Link>
              <Link
                href="/explore"
                className="inline-flex min-h-[44px] items-center gap-2 rounded-control bg-brand-900 px-4 text-[14px] font-semibold text-white hover:bg-brand-700"
              >
                <Compass className="h-4 w-4" aria-hidden="true" />
                Explore fields
              </Link>
            </div>
          </div>
        </Card>
      </section>

      {/* 2. Profile completion & Recommended next steps */}
      <div className="grid gap-6 lg:grid-cols-3">
        <section aria-labelledby="profile-setup-heading" className="lg:col-span-1">
          <Card className="h-full space-y-4">
            <CardHeader>
              <div className="flex items-center justify-between gap-2">
                <CardTitle id="profile-setup-heading">Account readiness</CardTitle>
                <Badge tone="info">
                  {data.profileCompletion.completedCount}/{data.profileCompletion.totalCount}
                </Badge>
              </div>
              <CardDescription>
                Only details needed for currently active features are checked here.
              </CardDescription>
            </CardHeader>

            <ul className="space-y-2.5 text-[14px]">
              {data.profileCompletion.items.map((item) => (
                <li key={item.key} className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-2 text-text">
                    {item.completed ? (
                      <CheckCircle2
                        className="h-4 w-4 shrink-0 text-success"
                        aria-hidden="true"
                      />
                    ) : (
                      <Circle
                        className="h-4 w-4 shrink-0 text-text-subtle"
                        aria-hidden="true"
                      />
                    )}
                    <span>{item.label}</span>
                  </span>
                  {item.href && !item.completed ? (
                    <Link
                      href={item.href}
                      className="text-[13px] font-semibold text-brand-700 hover:underline"
                    >
                      Review
                    </Link>
                  ) : null}
                </li>
              ))}
            </ul>
          </Card>
        </section>

        <section aria-labelledby="next-steps-heading" className="lg:col-span-2">
          <Card className="h-full space-y-4">
            <CardHeader>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <CardTitle id="next-steps-heading">Recommended next steps</CardTitle>
                <Badge tone="neutral">Starter guide (static — not AI-generated)</Badge>
              </div>
              <CardDescription>
                Helpful first actions while interest selection and verified catalogues are rolled out.
              </CardDescription>
            </CardHeader>

            <div className="grid gap-3 sm:grid-cols-3">
              {data.recommendedNextSteps.map((step) => (
                <div
                  key={step.id}
                  className="flex flex-col justify-between rounded-control border border-border bg-background p-4"
                >
                  <div className="space-y-1.5">
                    <h3 className="text-[15px] font-semibold text-brand-900">{step.title}</h3>
                    <p className="text-[13px] leading-[1.45] text-text-muted">
                      {step.description}
                    </p>
                  </div>
                  <div className="pt-3">
                    <Link
                      href={step.href}
                      className="inline-flex min-h-[44px] items-center gap-1.5 text-[13px] font-semibold text-brand-700 hover:underline"
                    >
                      <span>{step.ctaLabel}</span>
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </section>
      </div>

      {/* 3. Explore fields */}
      <section aria-labelledby="explore-fields-heading" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 id="explore-fields-heading" className="text-[22px] font-bold text-brand-900">
              Explore fields
            </h2>
            <p className="text-[14px] text-text-muted">
              Broad areas you will be able to explore as hobbies, learning paths, or future options.
            </p>
          </div>
          <Link
            href="/explore"
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-control border border-border bg-surface px-4 text-[14px] font-semibold text-brand-900 hover:bg-surface-muted"
          >
            <span>Open Explore</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {data.exploreCategories.map((category) => (
            <Card key={category.slug} className="flex flex-col justify-between">
              <CardHeader>
                <CardTitle>{category.name}</CardTitle>
                <CardDescription>{category.summary}</CardDescription>
              </CardHeader>
              <div className="pt-2">
                <Link
                  href={`/explore?category=${encodeURIComponent(category.slug)}`}
                  className="inline-flex min-h-[44px] items-center gap-1.5 text-[14px] font-semibold text-brand-700 hover:underline"
                >
                  <span>Explore {category.name}</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            </Card>
          ))}
        </div>
      </section>

      {/* 4. My interests, Continue learning & My journey */}
      <div className="grid gap-6 lg:grid-cols-2">
        <section aria-labelledby="my-interests-heading">
          <Card className="h-full space-y-4">
            <CardHeader>
              <div className="flex items-center justify-between gap-2">
                <CardTitle id="my-interests-heading" className="flex items-center gap-2">
                  <Sparkles className="h-5 w-5 text-brand-700" aria-hidden="true" />
                  <span>My interests</span>
                </CardTitle>
                <Badge tone="neutral">{data.followedInterests.length} followed</Badge>
              </div>
              <CardDescription>
                Interests you follow stay saved here—and never lock you into one career.
              </CardDescription>
            </CardHeader>

            {data.interestsStatus === "unavailable" ? (
              <Alert tone="warning" title="Interests could not be loaded">
                Unable to load your saved interests right now. Your other sections remain
                available.
              </Alert>
            ) : data.followedInterests.length === 0 ? (
              <div className="rounded-control border border-dashed border-border bg-background p-5 text-center">
                <p className="text-[14px] font-semibold text-text">
                  No interests followed yet
                </p>
                <p className="mt-1 text-[13px] text-text-muted">
                  Browse broad categories in Explore and pick fields you want to try.
                </p>
                <div className="mt-3">
                  <Link
                    href="/explore"
                    className="inline-flex min-h-[44px] items-center rounded-control border border-border bg-surface px-4 text-[14px] font-semibold text-brand-900 hover:bg-surface-muted"
                  >
                    Browse Explore
                  </Link>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <ul className="space-y-2.5">
                  {data.followedInterests.slice(0, 5).map((item) => (
                    <li
                      key={item.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-control border border-border bg-background p-3"
                    >
                      <div>
                        <Link
                          href={`/explore/${item.slug}`}
                          className="text-[14px] font-semibold text-brand-900 hover:underline"
                        >
                          {item.name}
                        </Link>
                        <p className="text-[12px] text-text-muted">{item.categoryName}</p>
                      </div>
                      <Badge tone="brand">
                        {EXPLORATION_GOAL_LABELS[item.explorationGoal]}
                      </Badge>
                    </li>
                  ))}
                </ul>
                <Link
                  href="/journey"
                  className="inline-flex min-h-[44px] items-center gap-1.5 text-[14px] font-semibold text-brand-700 hover:underline"
                >
                  <span>Manage in My Journey</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            )}
          </Card>
        </section>

        <section aria-labelledby="continue-learning-heading">
          <Card className="h-full space-y-4">
            <CardHeader>
              <div className="flex items-center justify-between gap-2">
                <CardTitle id="continue-learning-heading" className="flex items-center gap-2">
                  <Route className="h-5 w-5 text-brand-700" aria-hidden="true" />
                  <span>Continue learning &amp; My journey</span>
                </CardTitle>
                <Badge tone="neutral">
                  {data.journeySummary.completedActivitiesCount} done
                </Badge>
              </div>
              <CardDescription>
                Track beginner activities and milestones without competitive scoring.
              </CardDescription>
            </CardHeader>

            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="rounded-control border border-border bg-background p-3">
                <p className="text-[20px] font-bold text-brand-900">
                  {data.journeySummary.followedInterestsCount}
                </p>
                <p className="text-[12px] text-text-muted">Interests</p>
              </div>
              <div className="rounded-control border border-border bg-background p-3">
                <p className="text-[20px] font-bold text-brand-900">
                  {data.journeySummary.completedActivitiesCount}
                </p>
                <p className="text-[12px] text-text-muted">Activities</p>
              </div>
              <div className="rounded-control border border-border bg-background p-3">
                <p className="text-[20px] font-bold text-brand-900">
                  {data.journeySummary.savedOpportunitiesCount}
                </p>
                <p className="text-[12px] text-text-muted">Saved</p>
              </div>
            </div>

            {data.pathwaysStatus === "unavailable" ? (
              <Alert tone="warning" title="Learning progress unavailable">
                Could not load your active roadmaps right now.
              </Alert>
            ) : data.continueLearning.length === 0 ? (
              <div className="rounded-control border border-dashed border-border bg-background p-4 text-center">
                <p className="text-[14px] font-semibold text-text">
                  No active roadmaps yet
                </p>
                <p className="mt-1 text-[13px] text-text-muted">
                  Pick a grade-aware pathway and start your first beginner activity.
                </p>
                <div className="mt-3 flex flex-wrap justify-center gap-2">
                  <Link
                    href="/pathways"
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-control border border-border bg-surface px-4 text-[14px] font-semibold text-brand-900 hover:bg-surface-muted"
                  >
                    <MapIcon className="h-4 w-4" aria-hidden="true" />
                    Browse Pathways
                  </Link>
                </div>
              </div>
            ) : (
              <div className="space-y-2.5">
                {data.continueLearning.slice(0, 4).map((rm) => (
                  <div
                    key={rm.roadmapId}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-control border border-border bg-background p-3"
                  >
                    <div>
                      <Link
                        href={`/roadmap/${rm.interestSlug}?gradeBand=${rm.gradeBand}`}
                        className="text-[14px] font-semibold text-brand-900 hover:underline"
                      >
                        {rm.title}
                      </Link>
                      <p className="text-[12px] text-text-muted">
                        {GRADE_BAND_LABELS[rm.gradeBand]}
                      </p>
                    </div>
                    <Badge tone="success">
                      {rm.completedSteps}/{rm.totalSteps} steps
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </section>
      </div>

      {/* 5. Saved opportunities & Notifications */}
      <div className="grid gap-6 lg:grid-cols-2">
        <section aria-labelledby="saved-opportunities-heading">
          <Card className="h-full space-y-4">
            <CardHeader>
              <div className="flex items-center justify-between gap-2">
                <CardTitle id="saved-opportunities-heading" className="flex items-center gap-2">
                  <Bookmark className="h-5 w-5 text-brand-700" aria-hidden="true" />
                  <span>Saved opportunities</span>
                </CardTitle>
                <Badge tone="neutral">{data.savedOpportunities.length} saved</Badge>
              </div>
              <CardDescription>
                Verified listings display their source, eligibility, and last-checked date.
              </CardDescription>
            </CardHeader>

            {data.opportunitiesStatus === "unavailable" ? (
              <Alert tone="warning" title="Saved opportunities unavailable">
                Could not load your saved opportunities right now.
              </Alert>
            ) : data.savedOpportunities.length === 0 ? (
              <div className="rounded-control border border-dashed border-border bg-background p-5 text-center">
                <p className="text-[14px] font-semibold text-text">
                  No saved opportunities yet
                </p>
                <p className="mt-1 text-[13px] text-text-muted">
                  Browse the verified directory to save programmes you want to review with your
                  guardian.
                </p>
                <div className="mt-3">
                  <Link
                    href="/opportunities"
                    className="inline-flex min-h-[44px] items-center rounded-control border border-border bg-surface px-4 text-[14px] font-semibold text-brand-900 hover:bg-surface-muted"
                  >
                    Open Opportunities
                  </Link>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <ul className="space-y-2.5">
                  {data.savedOpportunities.slice(0, 4).map((saved) => (
                    <li
                      key={saved.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-control border border-border bg-background p-3"
                    >
                      <div>
                        <Link
                          href={`/opportunities/${saved.opportunityId}`}
                          className="text-[14px] font-semibold text-brand-900 hover:underline"
                        >
                          {saved.opportunity.title}
                        </Link>
                        <p className="text-[12px] text-text-muted">
                          {saved.opportunity.organizerName}
                        </p>
                      </div>
                      <Badge tone="info">
                        {SAVED_STATUS_LABELS[saved.applicationStatus]}
                      </Badge>
                    </li>
                  ))}
                </ul>
                <Link
                  href="/saved-opportunities"
                  className="inline-flex min-h-[44px] items-center gap-1.5 text-[14px] font-semibold text-brand-700 hover:underline"
                >
                  <span>Manage saved opportunities</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            )}
          </Card>
        </section>

        <section aria-labelledby="notifications-heading">
          <Card className="h-full space-y-4">
            <CardHeader>
              <div className="flex items-center justify-between gap-2">
                <CardTitle id="notifications-heading" className="flex items-center gap-2">
                  <Bell className="h-5 w-5 text-brand-700" aria-hidden="true" />
                  <span>Notifications</span>
                </CardTitle>
                <Link
                  href="/notifications"
                  className="text-[13px] font-semibold text-brand-700 hover:underline"
                >
                  View all
                </Link>
              </div>
              <CardDescription>
                Account updates and future alerts when verified opportunities match your interests.
              </CardDescription>
            </CardHeader>

            {data.notificationsStatus === "unavailable" ? (
              <div className="space-y-3">
                <Alert tone="warning" title="Notifications could not be loaded">
                  Optional notification details are temporarily unavailable. Your dashboard and
                  account remain ready to use.
                </Alert>
                {retryError ? <Alert tone="danger">{retryError}</Alert> : null}
                <Button
                  variant="secondary"
                  onClick={handleRetryNotifications}
                  isLoading={isRetrying}
                >
                  <RefreshCw className="h-4 w-4" aria-hidden="true" />
                  Retry notifications
                </Button>
              </div>
            ) : data.notifications.length === 0 ? (
              <div className="rounded-control border border-dashed border-border bg-background p-5 text-center">
                <p className="text-[14px] font-semibold text-text">
                  You&apos;re all caught up
                </p>
                <p className="mt-1 text-[13px] text-text-muted">
                  No new notifications right now.
                </p>
              </div>
            ) : (
              <ul className="space-y-2.5">
                {data.notifications.map((note) => (
                  <li
                    key={note.id}
                    className="rounded-control border border-border bg-background p-3.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-[14px] font-semibold text-text">{note.title}</p>
                      {!note.readAt ? <Badge tone="info">New</Badge> : null}
                    </div>
                    <p className="mt-1 text-[13px] text-text-muted">{note.message}</p>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </section>
      </div>
    </div>
  );
}
