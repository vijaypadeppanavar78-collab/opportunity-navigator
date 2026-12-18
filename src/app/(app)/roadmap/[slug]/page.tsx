import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { AppShell } from "@/components/layout/app-shell";
import { Alert } from "@/components/ui/alert";
import { Card } from "@/components/ui/card";
import { RoadmapDetailView } from "@/features/pathways/components/roadmap-detail-view";
import { GRADE_BANDS } from "@/features/pathways/schemas";
import { requirePageSessionUser } from "@/lib/auth/session";
import { getPathwayDetail } from "@/server/services/pathway-service";

export const dynamic = "force-dynamic";

const bandSchema = z.enum(GRADE_BANDS).optional();

export default async function RoadmapPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ gradeBand?: string }>;
}) {
  const { slug } = await params;
  const rawQuery = await searchParams;
  const parsedBand = bandSchema.safeParse(rawQuery.gradeBand || undefined);

  const sessionUser = await requirePageSessionUser(`/roadmap/${slug}`);
  const result = await getPathwayDetail(
    slug,
    parsedBand.success ? parsedBand.data : undefined,
    sessionUser
  );

  if (result.configured && !result.interestFound && !result.detail) {
    notFound();
  }

  return (
    <AppShell displayName={sessionUser.account.displayName}>
      {!result.configured ? (
        <Alert tone="info" title="Pathways database not connected yet">
          Configure Supabase credentials in <code>.env.local</code> and apply migration{" "}
          <code>202611250004_phase4_pathways_progress.sql</code> to open this roadmap.
        </Alert>
      ) : result.detail ? (
        <RoadmapDetailView detail={result.detail} />
      ) : (
        <Card className="space-y-4">
          <h1 className="text-[24px] font-bold text-brand-900">
            {result.interestFound?.name ?? "Roadmap"} roadmap coming soon
          </h1>
          <p className="text-[15px] text-text-muted">
            We are still reviewing the grade-aware starter roadmap for this field. You can
            explore other reviewed roadmaps or return to the field guide anytime.
          </p>
          <div className="flex flex-wrap gap-3">
            <Link
              href="/pathways"
              className="inline-flex min-h-[44px] items-center rounded-control bg-brand-900 px-4 text-[14px] font-semibold text-white hover:bg-brand-700"
            >
              Browse all roadmaps
            </Link>
            <Link
              href={`/explore/${result.interestFound?.slug ?? slug}`}
              className="inline-flex min-h-[44px] items-center rounded-control border border-border bg-surface px-4 text-[14px] font-semibold text-brand-900 hover:bg-surface-muted"
            >
              Back to field guide
            </Link>
          </div>
        </Card>
      )}
    </AppShell>
  );
}
