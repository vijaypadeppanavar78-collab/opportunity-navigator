"use client";

import * as React from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="mx-auto flex min-h-screen max-w-content items-center justify-center px-4 py-12">
      <Card className="max-w-lg space-y-4 text-center">
        <h1 className="text-[24px] font-bold text-brand-900">
          Something unexpected happened
        </h1>
        <p className="text-[16px] text-text-muted">
          We could not complete this request right now. Please try again or return to the home page.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <Button onClick={reset}>Try again</Button>
          <Link
            href="/"
            className="inline-flex min-h-[44px] items-center rounded-control border border-border bg-surface px-4 text-[14px] font-semibold text-brand-900 hover:bg-surface-muted"
          >
            Back to home
          </Link>
        </div>
      </Card>
    </main>
  );
}
