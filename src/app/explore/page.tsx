import { AppShell } from "@/components/layout/app-shell";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { ExploreBrowser } from "@/features/explore/components/explore-browser";
import { exploreFilterSchema } from "@/features/explore/schemas";
import { getCurrentSessionUser } from "@/lib/auth/session";
import { listExploreCatalog } from "@/server/services/explore-service";

export const dynamic = "force-dynamic";

export default async function ExplorePage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; category?: string; mode?: string }>;
}) {
  const rawParams = await searchParams;
  const parsed = exploreFilterSchema.safeParse({
    q: rawParams.q ?? "",
    category: rawParams.category ?? "",
    mode: rawParams.mode ?? "",
  });

  const filters = parsed.success
    ? parsed.data
    : { q: "", category: "", mode: "" as const };

  const sessionUser = await getCurrentSessionUser();
  const catalog = await listExploreCatalog(filters, sessionUser);

  const browser = (
    <ExploreBrowser
      configured={catalog.configured}
      categories={catalog.categories}
      interests={catalog.interests}
      initialQuery={filters.q}
      initialCategory={filters.category}
      initialMode={filters.mode}
    />
  );

  if (sessionUser) {
    return <AppShell displayName={sessionUser.account.displayName}>{browser}</AppShell>;
  }

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main
        id="main-content"
        className="mx-auto w-full max-w-content flex-1 px-4 py-8 sm:px-6 lg:px-8"
      >
        {browser}
      </main>
      <SiteFooter />
    </div>
  );
}
