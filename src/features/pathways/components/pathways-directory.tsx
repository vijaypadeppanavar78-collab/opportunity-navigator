"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, CheckCircle2, Route } from "lucide-react";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select } from "@/components/ui/input";
import { GRADE_BANDS, GRADE_BAND_LABELS } from "@/features/pathways/schemas";
import type { AppErrorResponse } from "@/lib/errors/app-error";
import type { GradeBand, PathwaySummary } from "@/types/domain";

export function PathwaysDirectory({
  configured,
  savedGradeBand,
  activeGradeBand,
  pathways,
}: {
  configured: boolean;
  savedGradeBand: GradeBand | null;
  activeGradeBand: GradeBand;
  pathways: PathwaySummary[];
}) {
  const router = useRouter();
  const [selectedBand, setSelectedBand] = React.useState<GradeBand>(activeGradeBand);
  const [isSaving, setIsSaving] = React.useState(false);
  const [statusMsg, setStatusMsg] = React.useState<string | null>(null);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);

  async function handleGradeBandChange(nextBand: GradeBand) {
    setSelectedBand(nextBand);
    setIsSaving(true);
    setStatusMsg(null);
    setErrorMsg(null);
    try {
      const response = await fetch("/api/student/grade-band", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ gradeBand: nextBand }),
      });

      if (!response.ok) {
        const err = (await response.json()) as AppErrorResponse;
        setErrorMsg(err.error?.message ?? "Could not save your grade band.");
        return;
      }

      setStatusMsg(`Showing guidance tailored for ${GRADE_BAND_LABELS[nextBand]}.`);
      router.push(`/pathways?gradeBand=${encodeURIComponent(nextBand)}`);
      router.refresh();
    } catch {
      setErrorMsg("Network error while saving your grade band.");
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone="brand">Curated guidance</Badge>
          <Badge tone="info">
            {savedGradeBand
              ? `Your grade band: ${GRADE_BAND_LABELS[savedGradeBand]}`
              : "General baseline (select your grade band)"}
          </Badge>
        </div>
        <h1 className="text-[28px] font-bold leading-[1.2] text-brand-900 sm:text-[32px]">
          Grade-Aware Pathways &amp; Learning Guidance
        </h1>
        <p className="max-w-3xl text-[16px] text-text-muted">
          Practical, age-appropriate starter steps, realistic routines, and cost context.
          These curated guides are general starting suggestions—never guarantees or talent
          labels.
        </p>
      </div>

      {!configured ? (
        <Alert tone="info" title="Pathways database not connected yet">
          Configure Supabase credentials in <code>.env.local</code> and apply migration{" "}
          <code>202611250004_phase4_pathways_progress.sql</code> to load grade-aware
          roadmaps.
        </Alert>
      ) : (
        <>
          <Card className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2 md:items-end">
              <div className="space-y-1.5">
                <label
                  htmlFor="pathway-grade-band"
                  className="block text-[14px] font-semibold text-text"
                >
                  Choose your grade / age band
                </label>
                <Select
                  id="pathway-grade-band"
                  value={selectedBand}
                  disabled={isSaving}
                  onChange={(e) => handleGradeBandChange(e.target.value as GradeBand)}
                >
                  {GRADE_BANDS.map((band) => (
                    <option key={band} value={band}>
                      {GRADE_BAND_LABELS[band]}
                    </option>
                  ))}
                </Select>
              </div>
              <p className="text-[13px] text-text-muted">
                Curated baseline content is reviewed by editors; selecting your grade band
                adapts activity complexity and language to your school stage.
              </p>
            </div>

            {statusMsg ? <Alert tone="success">{statusMsg}</Alert> : null}
            {errorMsg ? <Alert tone="danger">{errorMsg}</Alert> : null}
          </Card>

          {pathways.length === 0 ? (
            <Card className="py-10 text-center">
              <p className="text-[16px] font-semibold text-text">
                No reviewed roadmaps found for this grade band yet
              </p>
              <p className="mt-1 text-[14px] text-text-muted">
                Try another grade band or explore fields in Explore.
              </p>
            </Card>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {pathways.map((pathway) => (
                <Card key={pathway.id} className="flex flex-col justify-between gap-4">
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <Badge tone="brand">{pathway.categoryName}</Badge>
                      <Badge
                        tone={pathway.completedSteps > 0 ? "success" : "neutral"}
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                        {pathway.completedSteps}/{pathway.totalSteps} steps done
                      </Badge>
                    </div>
                    <CardHeader className="mb-0">
                      <CardTitle className="flex items-center gap-2">
                        <Route className="h-5 w-5 text-brand-700" aria-hidden="true" />
                        <span>{pathway.title}</span>
                      </CardTitle>
                      <CardDescription>{pathway.whatThisPathInvolves}</CardDescription>
                    </CardHeader>
                    <p className="text-[13px] text-text-muted">
                      <strong>Equipment &amp; cost:</strong> {pathway.equipmentAndCost}
                    </p>
                  </div>

                  <div className="border-t border-border pt-3">
                    <Link
                      href={`/roadmap/${pathway.interestSlug}?gradeBand=${encodeURIComponent(
                        pathway.gradeBand
                      )}`}
                      className="inline-flex min-h-[44px] items-center gap-1.5 text-[14px] font-semibold text-brand-700 hover:underline"
                    >
                      <span>Open roadmap &amp; activities</span>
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
