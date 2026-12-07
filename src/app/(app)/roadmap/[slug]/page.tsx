import { notFound } from "next/navigation";
import { z } from "zod";
import { AppShell } from "@/components/layout/app-shell";
import { Alert } from "@/components/ui/alert";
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

  if (result.configured && !result.detail) {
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
      ) : null}
    </AppShell>
  );
}
