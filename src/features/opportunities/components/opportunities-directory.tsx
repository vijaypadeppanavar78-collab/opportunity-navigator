"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight, BookmarkCheck, Calendar, MapPin, Search, ShieldCheck } from "lucide-react";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Select } from "@/components/ui/input";
import {
  COST_TYPE_LABELS,
  MODE_LABELS,
  OPPORTUNITY_COST_TYPES,
  OPPORTUNITY_MODES,
} from "@/features/opportunities/schemas";
import { GRADE_BANDS, GRADE_BAND_LABELS } from "@/features/pathways/schemas";
import type {
  GradeBand,
  OpportunityCostType,
  OpportunityMode,
  OpportunitySummary,
} from "@/types/domain";

export function OpportunitiesDirectory({
  configured,
  opportunities,
  interests,
}: {
  configured: boolean;
  opportunities: OpportunitySummary[];
  interests: Array<{ id: string; slug: string; name: string }>;
}) {
  const [query, setQuery] = React.useState("");
  const [interestSlug, setInterestSlug] = React.useState("");
  const [mode, setMode] = React.useState<OpportunityMode | "">("");
  const [costType, setCostType] = React.useState<OpportunityCostType | "">("");
  const [gradeBand, setGradeBand] = React.useState<GradeBand | "">("");
  const [includeExpired, setIncludeExpired] = React.useState(false);

  const filtered = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    return opportunities.filter((item) => {
      if (!includeExpired && item.effectiveExpired) return false;
      if (interestSlug && item.interestSlug !== interestSlug) return false;
      if (mode && item.mode !== mode) return false;
      if (costType && item.costType !== costType) return false;
      if (gradeBand && !item.gradeBands.includes(gradeBand)) return false;
      if (q) {
        const hay = `${item.title} ${item.organizerName} ${item.description} ${item.cityRegion} ${item.interestName ?? ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [opportunities, query, interestSlug, mode, costType, gradeBand, includeExpired]);

  function clearFilters() {
    setQuery("");
    setInterestSlug("");
    setMode("");
    setCostType("");
    setGradeBand("");
    setIncludeExpired(false);
  }

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <Badge tone="brand">Source-backed directory</Badge>
        <h1 className="text-[28px] font-bold leading-[1.2] text-brand-900 sm:text-[32px]">
          Opportunities &amp; Verified Programmes
        </h1>
        <p className="max-w-3xl text-[16px] text-text-muted">
          Every listing shows its organizer, eligibility, source, and last-checked date.
          Sample/demo entries are labeled explicitly and never presented as live academies.
          Opportunity Navigator never guarantees admission, funding, or selection.
        </p>
      </div>

      {!configured ? (
        <Alert tone="info" title="Opportunities database not connected yet">
          Configure Supabase credentials in <code>.env.local</code> and apply migration{" "}
          <code>202611250005_phase5_opportunities.sql</code> to load verified and
          sample-labeled listings.
        </Alert>
      ) : (
        <>
          <Card className="space-y-4">
            <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-4">
              <div className="space-y-1.5 lg:col-span-2">
                <label
                  htmlFor="opp-search"
                  className="block text-[14px] font-semibold text-text"
                >
                  Search programmes or locations
                </label>
                <div className="relative">
                  <Search
                    className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-subtle"
                    aria-hidden="true"
                  />
                  <Input
                    id="opp-search"
                    type="search"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Try Khelo India, choir, coding, Bengaluru..."
                    className="pl-9"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="opp-interest"
                  className="block text-[14px] font-semibold text-text"
                >
                  Interest field
                </label>
                <Select
                  id="opp-interest"
                  value={interestSlug}
                  onChange={(e) => setInterestSlug(e.target.value)}
                >
                  <option value="">All fields</option>
                  {interests.map((item) => (
                    <option key={item.id} value={item.slug}>
                      {item.name}
                    </option>
                  ))}
                </Select>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="opp-mode"
                  className="block text-[14px] font-semibold text-text"
                >
                  Format
                </label>
                <Select
                  id="opp-mode"
                  value={mode}
                  onChange={(e) => setMode(e.target.value as OpportunityMode | "")}
                >
                  <option value="">All formats</option>
                  {OPPORTUNITY_MODES.map((m) => (
                    <option key={m} value={m}>
                      {MODE_LABELS[m]}
                    </option>
                  ))}
                </Select>
              </div>
            </div>

            <div className="grid gap-3 md:grid-cols-3 md:items-end">
              <div className="space-y-1.5">
                <label
                  htmlFor="opp-cost"
                  className="block text-[14px] font-semibold text-text"
                >
                  Cost
                </label>
                <Select
                  id="opp-cost"
                  value={costType}
                  onChange={(e) => setCostType(e.target.value as OpportunityCostType | "")}
                >
                  <option value="">Any cost</option>
                  {OPPORTUNITY_COST_TYPES.map((c) => (
                    <option key={c} value={c}>
                      {COST_TYPE_LABELS[c]}
                    </option>
                  ))}
                </Select>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="opp-grade"
                  className="block text-[14px] font-semibold text-text"
                >
                  Grade band
                </label>
                <Select
                  id="opp-grade"
                  value={gradeBand}
                  onChange={(e) => setGradeBand(e.target.value as GradeBand | "")}
                >
                  <option value="">All grade bands</option>
                  {GRADE_BANDS.map((g) => (
                    <option key={g} value={g}>
                      {GRADE_BAND_LABELS[g]}
                    </option>
                  ))}
                </Select>
              </div>

              <label className="flex min-h-[44px] cursor-pointer items-center gap-2 text-[14px] text-text">
                <input
                  type="checkbox"
                  checked={includeExpired}
                  onChange={(e) => setIncludeExpired(e.target.checked)}
                  className="h-4 w-4 rounded border-border text-brand-900 focus:ring-brand-500"
                />
                <span>Include expired listings</span>
              </label>
            </div>
          </Card>

          {filtered.length === 0 ? (
            <Card className="space-y-3 py-10 text-center">
              <p className="text-[16px] font-semibold text-text">
                No matching opportunities found right now
              </p>
              <p className="mx-auto max-w-lg text-[14px] text-text-muted">
                We never invent listings when none match. Try broadening your filters, or
                follow your interest in Explore to get notified when new verified
                programmes are added.
              </p>
              <div className="flex flex-wrap justify-center gap-2 pt-2">
                <Button variant="secondary" onClick={clearFilters}>
                  Clear filters
                </Button>
                <Link
                  href="/explore"
                  className="inline-flex min-h-[44px] items-center rounded-control border border-border bg-surface px-4 text-[14px] font-semibold text-brand-900 hover:bg-surface-muted"
                >
                  Browse Explore
                </Link>
              </div>
            </Card>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {filtered.map((item) => (
                <Card key={item.id} className="flex flex-col justify-between gap-4">
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {item.effectiveExpired ? (
                        <Badge tone="danger">Expired</Badge>
                      ) : item.verificationStatus === "verified" ? (
                        <Badge tone="success">
                          <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                          Verified source
                        </Badge>
                      ) : (
                        <Badge tone="warning">Needs update</Badge>
                      )}

                      {item.isSampleDemo ? (
                        <Badge tone="warning">Sample / Demo</Badge>
                      ) : null}

                      {item.isGovernmentProgramme ? (
                        <Badge tone="info">Official Public Programme Info</Badge>
                      ) : null}

                      {item.isSponsored ? <Badge tone="neutral">Sponsored</Badge> : null}

                      {item.isSaved ? (
                        <Badge tone="brand">
                          <BookmarkCheck className="h-3.5 w-3.5" aria-hidden="true" />
                          Saved
                        </Badge>
                      ) : null}
                    </div>

                    <CardHeader className="mb-0">
                      <CardTitle>{item.title}</CardTitle>
                      <p className="text-[13px] font-medium text-brand-700">
                        {item.organizerName}
                      </p>
                      <CardDescription>{item.description}</CardDescription>
                    </CardHeader>

                    <div className="flex flex-wrap gap-3 text-[13px] text-text-muted">
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-4 w-4" aria-hidden="true" />
                        {MODE_LABELS[item.mode]} &bull; {item.cityRegion}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="h-4 w-4" aria-hidden="true" />
                        {item.deadlineAt
                          ? `Deadline: ${new Date(item.deadlineAt).toLocaleDateString("en-IN")}`
                          : "Ongoing / check official dates"}
                      </span>
                    </div>

                    <p className="text-[13px] text-text-muted">
                      <strong>Source:</strong> {item.sourceLabel}
                      {item.lastCheckedAt
                        ? ` (checked ${new Date(item.lastCheckedAt).toLocaleDateString("en-IN")})`
                        : ""}
                    </p>
                  </div>

                  <div className="border-t border-border pt-3">
                    <Link
                      href={`/opportunities/${item.id}`}
                      className="inline-flex min-h-[44px] items-center gap-1.5 text-[14px] font-semibold text-brand-700 hover:underline"
                    >
                      <span>View details, eligibility &amp; source</span>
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
