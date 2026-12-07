import { z } from "zod";
import { AppShell } from "@/components/layout/app-shell";
import { PathwaysDirectory } from "@/features/pathways/components/pathways-directory";
import { GRADE_BANDS } from "@/features/pathways/schemas";
import { requirePageSessionUser } from "@/lib/auth/session";
import { listPathwaysDirectory } from "@/server/services/pathway-service";

export const dynamic = "force-dynamic";

const bandSchema = z.enum(GRADE_BANDS).optional();

export default async function PathwaysPage({
  searchParams,
}: {
  searchParams: Promise<{ gradeBand?: string; interest?: string }>;
}) {
  const sessionUser = await requirePageSessionUser("/pathways");
  const raw = await searchParams;
  const parsedBand = bandSchema.safeParse(raw.gradeBand || undefined);

  const data = await listPathwaysDirectory(sessionUser, {
    gradeBand: parsedBand.success ? parsedBand.data : undefined,
    interestSlug: raw.interest || undefined,
  });

  return (
    <AppShell displayName={sessionUser.account.displayName}>
      <PathwaysDirectory
        configured={data.configured}
        savedGradeBand={data.savedGradeBand}
        activeGradeBand={data.activeGradeBand}
        pathways={data.pathways}
      />
    </AppShell>
  );
}
