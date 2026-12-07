import Link from "next/link";
import { ArrowLeft, ArrowRight, BookOpen, ShieldCheck } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { FollowInterestControl } from "@/features/explore/components/follow-interest-control";
import { PATHWAY_MODE_LABELS } from "@/features/explore/schemas";
import type { InterestDetail } from "@/types/domain";

export function InterestDetailView({
  detail,
  isAuthenticated,
}: {
  detail: InterestDetail;
  isAuthenticated: boolean;
}) {
  const reviewedDate = new Date(detail.reviewedAt).toLocaleDateString("en-IN", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });

  return (
    <div className="space-y-8">
      <div className="space-y-3">
        <Link
          href="/explore"
          className="inline-flex min-h-[44px] items-center gap-1.5 text-[14px] font-semibold text-brand-700 hover:underline"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Explore
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          <Badge tone="brand">{detail.categoryName}</Badge>
          {detail.pathwayModes.map((mode) => (
            <Badge key={mode} tone="neutral">
              {PATHWAY_MODE_LABELS[mode]}
            </Badge>
          ))}
        </div>

        <h1 className="text-[28px] font-bold leading-[1.2] text-brand-900 sm:text-[32px]">
          {detail.name}
        </h1>
        <p className="max-w-3xl text-[17px] leading-[1.55] text-text-muted">
          {detail.overview}
        </p>
        <div className="pt-1">
          <Link
            href={`/roadmap/${detail.slug}`}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-control border border-border bg-surface px-4 text-[14px] font-semibold text-brand-900 hover:bg-surface-muted"
          >
            <span>Open grade-aware roadmap</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </div>

      <FollowInterestControl
        interestId={detail.id}
        interestSlug={detail.slug}
        interestName={detail.name}
        isAuthenticated={isAuthenticated}
        initialFollowed={detail.followedRecord}
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="space-y-3">
          <CardHeader className="mb-0">
            <CardTitle>What people do in this field</CardTitle>
          </CardHeader>
          <ul className="list-disc space-y-2 pl-5 text-[14px] text-text">
            {detail.whatPractitionersDo.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </Card>

        <Card className="space-y-3">
          <CardHeader className="mb-0">
            <CardTitle>Skills you can develop</CardTitle>
          </CardHeader>
          <ul className="list-disc space-y-2 pl-5 text-[14px] text-text">
            {detail.skillsToDevelop.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </Card>

        <Card className="space-y-3">
          <CardHeader className="mb-0">
            <CardTitle>Effort &amp; honest realities</CardTitle>
          </CardHeader>
          <ul className="list-disc space-y-2 pl-5 text-[14px] text-text">
            {detail.challengesAndRealities.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </Card>
      </div>

      <section aria-labelledby="pathway-options-heading" className="space-y-4">
        <div>
          <h2 id="pathway-options-heading" className="text-[22px] font-bold text-brand-900">
            Different ways to pursue {detail.name}
          </h2>
          <p className="text-[14px] text-text-muted">
            Not every hobby has to become a career. You can enjoy something for fun, learn
            steadily, or explore long-term options later.
          </p>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          <Card>
            <CardHeader>
              <Badge tone="brand">Hobby / Recreational</Badge>
              <CardTitle className="pt-2">Enjoy it for fun</CardTitle>
            </CardHeader>
            <CardDescription>{detail.recreationalPath}</CardDescription>
          </Card>

          <Card>
            <CardHeader>
              <Badge tone="info">Learning &amp; Practice</Badge>
              <CardTitle className="pt-2">Build skills step by step</CardTitle>
            </CardHeader>
            <CardDescription>{detail.learningPath}</CardDescription>
          </Card>

          <Card>
            <CardHeader>
              <Badge tone="neutral">Professional Possibilities</Badge>
              <CardTitle className="pt-2">Future roles (optional)</CardTitle>
            </CardHeader>
            <CardDescription>{detail.professionalPath}</CardDescription>
          </Card>
        </div>
      </section>

      {detail.relatedInterests.length > 0 ? (
        <section aria-labelledby="related-interests-heading" className="space-y-4">
          <div>
            <h2
              id="related-interests-heading"
              className="text-[22px] font-bold text-brand-900"
            >
              Related fields to explore
            </h2>
            <p className="text-[14px] text-text-muted">
              Optional connected areas—exploring these does not replace your original interest.
            </p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {detail.relatedInterests.map((rel) => (
              <Card key={rel.id} className="flex flex-col justify-between gap-3">
                <div className="space-y-1.5">
                  <CardTitle>{rel.name}</CardTitle>
                  <p className="text-[14px] text-text-muted">{rel.shortSummary}</p>
                  <p className="text-[13px] text-brand-700">
                    Why this connects: {rel.relationshipReason}
                  </p>
                </div>
                <div>
                  <Link
                    href={`/explore/${rel.slug}`}
                    className="inline-flex min-h-[44px] items-center gap-1.5 text-[14px] font-semibold text-brand-700 hover:underline"
                  >
                    <span>View {rel.name}</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </div>
              </Card>
            ))}
          </div>
        </section>
      ) : null}

      <Card className="bg-surface-muted/60">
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
      </Card>
    </div>
  );
}
