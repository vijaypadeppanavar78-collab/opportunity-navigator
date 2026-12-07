"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight, Clock, MapPin, Search, ShieldCheck } from "lucide-react";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Select } from "@/components/ui/input";
import {
  MENTOR_PRICING_TYPES,
  PRICING_TYPE_LABELS,
} from "@/features/mentors/schemas";
import { MODE_LABELS, OPPORTUNITY_MODES } from "@/features/opportunities/schemas";
import type {
  MentorPricingType,
  MentorPublicProfile,
  OpportunityMode,
} from "@/types/domain";

export function MentorsDirectory({
  configured,
  mentors,
}: {
  configured: boolean;
  mentors: MentorPublicProfile[];
}) {
  const [query, setQuery] = React.useState("");
  const [format, setFormat] = React.useState<OpportunityMode | "">("");
  const [pricing, setPricing] = React.useState<MentorPricingType | "">("");

  const filtered = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    return mentors.filter((m) => {
      if (format && m.serviceFormat !== format) return false;
      if (pricing && m.pricingType !== pricing) return false;
      if (q) {
        const hay = `${m.displayName} ${m.headline} ${m.skills.join(" ")} ${m.cityRegion}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [mentors, query, format, pricing]);

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <Badge tone="brand">Guardian-mediated connections</Badge>
        <h1 className="text-[28px] font-bold leading-[1.2] text-brand-900 sm:text-[32px]">
          Verified Mentors &amp; Instructors
        </h1>
        <p className="max-w-3xl text-[16px] text-text-muted">
          Only staff-verified mentors and organizations appear here. There is no
          unmoderated adult-to-minor direct messaging—guidance requests always go to a
          parent or guardian for approval first.
        </p>
      </div>

      {!configured ? (
        <Alert tone="info" title="Mentors database not connected yet">
          Configure Supabase credentials in <code>.env.local</code> and apply migration{" "}
          <code>202611250006_phase6_mentors_safe_contact.sql</code> to load verified
          mentors.
        </Alert>
      ) : (
        <>
          <Card className="grid gap-3 md:grid-cols-3">
            <div className="space-y-1.5">
              <label
                htmlFor="mentor-search"
                className="block text-[14px] font-semibold text-text"
              >
                Search skill, name, or city
              </label>
              <div className="relative">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-subtle"
                  aria-hidden="true"
                />
                <Input
                  id="mentor-search"
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Try vocal coach, football, game design..."
                  className="pl-9"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="mentor-format"
                className="block text-[14px] font-semibold text-text"
              >
                Session format
              </label>
              <Select
                id="mentor-format"
                value={format}
                onChange={(e) => setFormat(e.target.value as OpportunityMode | "")}
              >
                <option value="">All formats</option>
                {OPPORTUNITY_MODES.map((m) => (
                  <option key={m} value={m}>
                    {MODE_LABELS[m]}
                  </option>
                ))}
              </Select>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="mentor-pricing"
                className="block text-[14px] font-semibold text-text"
              >
                Pricing
              </label>
              <Select
                id="mentor-pricing"
                value={pricing}
                onChange={(e) => setPricing(e.target.value as MentorPricingType | "")}
              >
                <option value="">Any pricing</option>
                {MENTOR_PRICING_TYPES.map((p) => (
                  <option key={p} value={p}>
                    {PRICING_TYPE_LABELS[p]}
                  </option>
                ))}
              </Select>
            </div>
          </Card>

          {filtered.length === 0 ? (
            <Card className="space-y-3 py-10 text-center">
              <p className="text-[16px] font-semibold text-text">
                No verified mentors match right now
              </p>
              <p className="mx-auto max-w-lg text-[14px] text-text-muted">
                We only display mentors whose identity and stated credentials have been
                reviewed by staff—never unverified profiles.
              </p>
              {(query || format || pricing) ? (
                <div>
                  <Button
                    variant="secondary"
                    onClick={() => {
                      setQuery("");
                      setFormat("");
                      setPricing("");
                    }}
                  >
                    Clear filters
                  </Button>
                </div>
              ) : null}
            </Card>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {filtered.map((mentor) => (
                <Card key={mentor.id} className="flex flex-col justify-between gap-4">
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge tone="success">
                        <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                        Verified mentor
                      </Badge>
                      {mentor.isSponsored ? (
                        <Badge tone="warning">Sponsored placement</Badge>
                      ) : null}
                      <Badge tone="neutral">{PRICING_TYPE_LABELS[mentor.pricingType]}</Badge>
                    </div>

                    <CardHeader className="mb-0">
                      <CardTitle>{mentor.displayName}</CardTitle>
                      <p className="text-[14px] font-medium text-brand-700">
                        {mentor.headline}
                      </p>
                      <CardDescription>{mentor.bio}</CardDescription>
                    </CardHeader>

                    <div className="flex flex-wrap gap-1.5">
                      {mentor.skills.map((skill) => (
                        <Badge key={skill} tone="brand">
                          {skill}
                        </Badge>
                      ))}
                    </div>

                    <div className="flex flex-wrap gap-3 text-[13px] text-text-muted">
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-4 w-4" aria-hidden="true" />
                        {MODE_LABELS[mentor.serviceFormat]} &bull; {mentor.cityRegion}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-4 w-4" aria-hidden="true" />
                        {mentor.responseExpectation}
                      </span>
                    </div>

                    <p className="text-[12px] text-text-muted">
                      <strong>Verification check:</strong> {mentor.verificationScope}
                    </p>
                  </div>

                  <div className="border-t border-border pt-3">
                    <Link
                      href={`/mentors/${mentor.id}`}
                      className="inline-flex min-h-[44px] items-center gap-1.5 text-[14px] font-semibold text-brand-700 hover:underline"
                    >
                      <span>View profile &amp; request guardian-approved guidance</span>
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
