import * as React from "react";
import { AlertCircle, Compass, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

export function LoadingState({
  label = "Loading...",
}: {
  label?: string;
}) {
  return (
    <Card
      role="status"
      aria-live="polite"
      className="flex flex-col items-center justify-center gap-3 py-12 text-center"
    >
      <Loader2 className="h-6 w-6 animate-spin text-brand-700" aria-hidden="true" />
      <p className="text-[14px] font-medium text-text-muted">{label}</p>
    </Card>
  );
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <Card className="flex flex-col items-center justify-center gap-3 py-10 text-center">
      <div className="flex h-11 w-11 items-center justify-center rounded-full bg-brand-100 text-brand-700">
        <Compass className="h-5 w-5" aria-hidden="true" />
      </div>
      <div className="max-w-md space-y-1">
        <h3 className="text-[18px] font-semibold text-text">{title}</h3>
        <p className="text-[14px] text-text-muted">{description}</p>
      </div>
      {action ? <div className="pt-2">{action}</div> : null}
    </Card>
  );
}

export function ErrorState({
  title = "We could not load this right now",
  description = "Please try again in a moment. Your saved data is safe.",
  onRetry,
}: {
  title?: string;
  description?: string;
  onRetry?: () => void;
}) {
  return (
    <Card
      role="alert"
      className="flex flex-col items-center justify-center gap-3 border-danger/30 bg-danger-bg/40 py-10 text-center"
    >
      <div className="flex h-11 w-11 items-center justify-center rounded-full bg-danger-bg text-danger">
        <AlertCircle className="h-5 w-5" aria-hidden="true" />
      </div>
      <div className="max-w-md space-y-1">
        <h3 className="text-[18px] font-semibold text-text">{title}</h3>
        <p className="text-[14px] text-text-muted">{description}</p>
      </div>
      {onRetry ? (
        <div className="pt-2">
          <Button variant="secondary" onClick={onRetry}>
            Try again
          </Button>
        </div>
      ) : null}
    </Card>
  );
}
