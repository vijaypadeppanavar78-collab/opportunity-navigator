import Link from "next/link";
import { ArrowLeft, Compass } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export function PhaseComingSoon({
  title,
  phaseLabel,
  description,
  whatToExpect,
}: {
  title: string;
  phaseLabel: string;
  description: string;
  whatToExpect: string[];
}) {
  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <Badge tone="info">{phaseLabel}</Badge>
        <h1 className="text-[28px] font-bold text-brand-900 sm:text-[32px]">
          {title}
        </h1>
        <p className="max-w-2xl text-[16px] text-text-muted">{description}</p>
      </div>

      <Card className="space-y-4">
        <CardHeader>
          <div className="flex items-center gap-2 text-brand-700">
            <Compass className="h-5 w-5" aria-hidden="true" />
            <CardTitle>Coming soon</CardTitle>
          </div>
          <CardDescription>
            This section is part of our phased rollout so every feature launches with
            verified content and safety checks.
          </CardDescription>
        </CardHeader>

        <ul className="list-disc space-y-1.5 pl-5 text-[14px] text-text">
          {whatToExpect.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>

        <div className="pt-2">
          <Link
            href="/dashboard"
            className="inline-flex min-h-[44px] items-center gap-2 rounded-control border border-border bg-surface px-4 text-[14px] font-semibold text-brand-900 hover:bg-surface-muted"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to Dashboard
          </Link>
        </div>
      </Card>
    </div>
  );
}
