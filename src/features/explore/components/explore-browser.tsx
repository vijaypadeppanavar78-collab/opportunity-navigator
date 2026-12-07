"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, Search } from "lucide-react";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Select } from "@/components/ui/input";
import { PATHWAY_MODE_LABELS } from "@/features/explore/schemas";
import type {
  InterestCategoryRecord,
  InterestSummary,
  PathwayMode,
} from "@/types/domain";

export function ExploreBrowser({
  configured,
  categories,
  interests,
  initialQuery = "",
  initialCategory = "",
  initialMode = "",
}: {
  configured: boolean;
  categories: InterestCategoryRecord[];
  interests: InterestSummary[];
  initialQuery?: string;
  initialCategory?: string;
  initialMode?: PathwayMode | "";
}) {
  const [query, setQuery] = React.useState(initialQuery);
  const [selectedCategory, setSelectedCategory] = React.useState(initialCategory);
  const [selectedMode, setSelectedMode] = React.useState<PathwayMode | "">(initialMode);

  const filtered = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    return interests.filter((item) => {
      if (selectedCategory && item.categorySlug !== selectedCategory) return false;
      if (selectedMode && !item.pathwayModes.includes(selectedMode)) return false;
      if (q) {
        const haystack = `${item.name} ${item.shortSummary} ${item.categoryName}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [interests, query, selectedCategory, selectedMode]);

  function clearFilters() {
    setQuery("");
    setSelectedCategory("");
    setSelectedMode("");
  }

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <Badge tone="brand">Explore without pressure</Badge>
        <h1 className="text-[28px] font-bold leading-[1.2] text-brand-900 sm:text-[32px]">
          Explore fields &amp; interests
        </h1>
        <p className="max-w-2xl text-[16px] text-text-muted">
          Discover sports, music, arts, coding, gaming-industry roles, trades,
          entrepreneurship, and academic fields. Exploring an interest never locks you into a
          permanent career choice.
        </p>
      </div>

      {!configured ? (
        <Alert tone="info" title="Database taxonomy not connected yet">
          Configure Supabase credentials in <code>.env.local</code> and apply migration{" "}
          <code>202611250003_phase3_explore_interests.sql</code> to load the reviewed
          interest taxonomy.
        </Alert>
      ) : (
        <>
          <Card className="space-y-4">
            <div className="grid gap-3 md:grid-cols-3">
              <div className="space-y-1.5 md:col-span-2">
                <label
                  htmlFor="explore-search"
                  className="block text-[14px] font-semibold text-text"
                >
                  Search fields or keywords
                </label>
                <div className="relative">
                  <Search
                    className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-subtle"
                    aria-hidden="true"
                  />
                  <Input
                    id="explore-search"
                    type="search"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Try football, singing, game design, coding..."
                    className="pl-9"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="explore-mode"
                  className="block text-[14px] font-semibold text-text"
                >
                  Pathway focus
                </label>
                <Select
                  id="explore-mode"
                  value={selectedMode}
                  onChange={(e) => setSelectedMode(e.target.value as PathwayMode | "")}
                >
                  <option value="">All pathway types</option>
                  <option value="recreational">Hobby / Recreational</option>
                  <option value="learning">Learning &amp; Practice</option>
                  <option value="professional">Future Career Option</option>
                </Select>
              </div>
            </div>

            <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by category">
              <button
                type="button"
                onClick={() => setSelectedCategory("")}
                aria-pressed={selectedCategory === ""}
                className={`min-h-[44px] rounded-full border px-3.5 text-[13px] font-semibold transition-colors ${
                  selectedCategory === ""
                    ? "border-brand-900 bg-brand-900 text-white"
                    : "border-border bg-surface text-text hover:bg-surface-muted"
                }`}
              >
                All categories
              </button>
              {categories.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setSelectedCategory(cat.slug)}
                  aria-pressed={selectedCategory === cat.slug}
                  className={`min-h-[44px] rounded-full border px-3.5 text-[13px] font-semibold transition-colors ${
                    selectedCategory === cat.slug
                      ? "border-brand-900 bg-brand-900 text-white"
                      : "border-border bg-surface text-text hover:bg-surface-muted"
                  }`}
                >
                  {cat.name}
                </button>
              ))}
            </div>
          </Card>

          {filtered.length === 0 ? (
            <Card className="space-y-3 py-10 text-center">
              <p className="text-[16px] font-semibold text-text">
                No matching fields found
              </p>
              <p className="text-[14px] text-text-muted">
                Try clearing filters or searching with a broader word.
              </p>
              <div>
                <Button variant="secondary" onClick={clearFilters}>
                  Clear filters
                </Button>
              </div>
            </Card>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {filtered.map((item) => (
                <Card key={item.id} className="flex flex-col justify-between gap-4">
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <Badge tone="brand">{item.categoryName}</Badge>
                      {item.isFollowed ? (
                        <Badge tone="success">
                          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                          Following
                        </Badge>
                      ) : null}
                    </div>
                    <CardHeader className="mb-0">
                      <CardTitle>{item.name}</CardTitle>
                      <CardDescription>{item.shortSummary}</CardDescription>
                    </CardHeader>
                    <div className="flex flex-wrap gap-1.5">
                      {item.pathwayModes.map((mode) => (
                        <Badge key={mode} tone="neutral">
                          {PATHWAY_MODE_LABELS[mode]}
                        </Badge>
                      ))}
                    </div>
                  </div>

                  <div className="border-t border-border pt-3">
                    <Link
                      href={`/explore/${item.slug}`}
                      className="inline-flex min-h-[44px] items-center gap-1.5 text-[14px] font-semibold text-brand-700 hover:underline"
                    >
                      <span>Explore {item.name}</span>
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </Link>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
