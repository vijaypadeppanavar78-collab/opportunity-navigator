"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight, Bot, Send, ShieldCheck } from "lucide-react";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select } from "@/components/ui/input";
import type { AiGuidanceResult } from "@/features/ai/schemas";
import { GRADE_BANDS, GRADE_BAND_LABELS } from "@/features/pathways/schemas";
import type { AppErrorResponse } from "@/lib/errors/app-error";
import type { GradeBand } from "@/types/domain";

const STARTER_QUESTIONS = [
  "How can a Grade 6 student start exploring football safely?",
  "What different roles exist in the gaming industry?",
  "How can I start practicing singing without straining my voice?",
];

export function AiGuidanceAssistant({
  aiEnabled,
  disabledReason,
  defaultGradeBand,
}: {
  aiEnabled: boolean;
  disabledReason?: string;
  defaultGradeBand?: GradeBand;
}) {
  const [question, setQuestion] = React.useState("");
  const [gradeBand, setGradeBand] = React.useState<GradeBand | "">(
    defaultGradeBand ?? "middle_school"
  );
  const [isLoading, setIsLoading] = React.useState(false);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);
  const [result, setResult] = React.useState<AiGuidanceResult | null>(null);

  async function submitQuestion(text: string) {
    setIsLoading(true);
    setErrorMsg(null);
    try {
      const response = await fetch("/api/ai/guidance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question: text,
          gradeBand: gradeBand || undefined,
        }),
      });

      const payload = (await response.json()) as AiGuidanceResult & AppErrorResponse;
      if (!response.ok) {
        setErrorMsg(
          payload.error?.message ??
            "Guidance assistant is unavailable right now. Browse Explore and Pathways directly."
        );
        return;
      }

      setResult(payload);
    } catch {
      setErrorMsg(
        "Network error reaching guidance assistant. Your Explore, Pathways, and Opportunities pages remain available."
      );
    } finally {
      setIsLoading(false);
    }
  }

  async function handleFormSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (question.trim().length < 4) return;
    await submitQuestion(question.trim());
  }

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone="info">
            <Bot className="h-3.5 w-3.5" aria-hidden="true" />
            AI-generated guidance
          </Badge>
          <Badge tone="neutral">Grounded in reviewed records</Badge>
        </div>
        <h1 className="text-[28px] font-bold leading-[1.2] text-brand-900 sm:text-[32px]">
          Guidance Assistant
        </h1>
        <p className="max-w-3xl text-[16px] text-text-muted">
          Ask questions to understand reviewed fields, beginner steps, or verified
          opportunities in simple language. AI guidance never guarantees outcomes, never
          judges talent, and never replaces a parent, guardian, or teacher.
        </p>
      </div>

      {!aiEnabled ? (
        <Card className="space-y-4">
          <Alert tone="info" title="AI Guidance Assistant is currently paused">
            {disabledReason ??
              "The AI assistant is turned off right now. You can continue exploring all fields, grade-aware pathways, and verified opportunities directly."}
          </Alert>
          <div className="flex flex-wrap gap-2">
            <Link
              href="/explore"
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-control bg-brand-900 px-4 text-[14px] font-semibold text-white hover:bg-brand-700"
            >
              <span>Browse Explore</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              href="/pathways"
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-control border border-border bg-surface px-4 text-[14px] font-semibold text-brand-900 hover:bg-surface-muted"
            >
              <span>Open Pathways</span>
            </Link>
            <Link
              href="/opportunities"
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-control border border-border bg-surface px-4 text-[14px] font-semibold text-brand-900 hover:bg-surface-muted"
            >
              <span>Browse Opportunities</span>
            </Link>
          </div>
        </Card>
      ) : (
        <>
          <Card className="space-y-4">
            <form onSubmit={handleFormSubmit} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-3">
                <div className="space-y-1.5 sm:col-span-1">
                  <label
                    htmlFor="ai-grade-band"
                    className="block text-[14px] font-semibold text-text"
                  >
                    Grade / age level
                  </label>
                  <Select
                    id="ai-grade-band"
                    value={gradeBand}
                    onChange={(e) => setGradeBand(e.target.value as GradeBand | "")}
                  >
                    {GRADE_BANDS.map((band) => (
                      <option key={band} value={band}>
                        {GRADE_BAND_LABELS[band]}
                      </option>
                    ))}
                  </Select>
                </div>

                <div className="space-y-1.5 sm:col-span-2">
                  <label
                    htmlFor="ai-question"
                    className="block text-[14px] font-semibold text-text"
                  >
                    Your question (do not share phone numbers or addresses)
                  </label>
                  <textarea
                    id="ai-question"
                    rows={2}
                    maxLength={500}
                    value={question}
                    onChange={(e) => setQuestion(e.target.value)}
                    placeholder="Ask about an interest, beginner steps, or verified programmes..."
                    className="w-full rounded-control border border-border bg-surface px-3 py-2 text-[14px] text-text"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <Button
                  type="submit"
                  isLoading={isLoading}
                  disabled={question.trim().length < 4}
                >
                  <Send className="h-4 w-4" aria-hidden="true" />
                  Ask assistant
                </Button>
              </div>
            </form>

            <div className="space-y-2 border-t border-border pt-3">
              <p className="text-[12px] font-semibold text-text-muted">
                Example questions
              </p>
              <div className="flex flex-wrap gap-2">
                {STARTER_QUESTIONS.map((sample) => (
                  <button
                    key={sample}
                    type="button"
                    onClick={() => {
                      setQuestion(sample);
                      void submitQuestion(sample);
                    }}
                    className="min-h-[44px] rounded-full border border-border bg-background px-3.5 text-left text-[13px] font-medium text-brand-900 hover:bg-surface-muted"
                  >
                    {sample}
                  </button>
                ))}
              </div>
            </div>
          </Card>

          {errorMsg ? (
            <Alert tone="warning" title="Assistant unavailable">
              <p>{errorMsg}</p>
              <div className="mt-2 flex flex-wrap gap-3">
                <Link href="/explore" className="font-semibold underline">
                  Go to Explore
                </Link>
                <Link href="/pathways" className="font-semibold underline">
                  Go to Pathways
                </Link>
                <Link href="/opportunities" className="font-semibold underline">
                  Go to Opportunities
                </Link>
              </div>
            </Alert>
          ) : null}

          {result ? (
            <Card className="space-y-4 border-brand-100">
              <CardHeader className="mb-0">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Badge tone="info">
                    <Bot className="h-3.5 w-3.5" aria-hidden="true" />
                    AI-generated guidance ({result.promptVersion})
                  </Badge>
                </div>
                <CardTitle className="pt-2">Guidance summary</CardTitle>
                <CardDescription>{result.limitationNote}</CardDescription>
              </CardHeader>

              <p className="whitespace-pre-line text-[15px] leading-[1.6] text-text">
                {result.answer}
              </p>

              {result.sources.length > 0 ? (
                <div className="space-y-2 border-t border-border pt-3">
                  <p className="flex items-center gap-1.5 text-[13px] font-semibold text-brand-900">
                    <ShieldCheck className="h-4 w-4 text-success" aria-hidden="true" />
                    <span>Reviewed &amp; verified platform sources</span>
                  </p>
                  <ul className="space-y-1.5 text-[13px]">
                    {result.sources.map((src) => (
                      <li key={src.href} className="flex flex-wrap items-center gap-2">
                        <Link
                          href={src.href}
                          className="font-semibold text-brand-700 hover:underline"
                        >
                          {src.title}
                        </Link>
                        {src.lastVerifiedAt ? (
                          <span className="text-text-muted">
                            (Last checked:{" "}
                            {new Date(src.lastVerifiedAt).toLocaleDateString("en-IN")})
                          </span>
                        ) : null}
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </Card>
          ) : null}
        </>
      )}
    </div>
  );
}
