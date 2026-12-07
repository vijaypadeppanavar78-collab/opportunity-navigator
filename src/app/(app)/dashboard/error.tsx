"use client";

import { ErrorState } from "@/components/feedback/state-views";

export default function DashboardError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="mx-auto max-w-content px-4 py-10 sm:px-6 lg:px-8">
      <ErrorState
        title="Unable to load your dashboard"
        description="Something went wrong while loading your workspace. Please retry in a moment."
        onRetry={reset}
      />
    </div>
  );
}
