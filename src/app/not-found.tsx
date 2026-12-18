import Link from "next/link";
import { Card } from "@/components/ui/card";

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-screen max-w-content items-center justify-center px-4 py-12">
      <Card className="max-w-lg space-y-4 text-center">
        <h1 className="text-[28px] font-bold text-brand-900">Page not found</h1>
        <p className="text-[16px] text-text-muted">
          The page you are looking for is not available or may be part of an upcoming phase.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <Link
            href="/dashboard"
            className="inline-flex min-h-[44px] items-center rounded-control bg-brand-900 px-5 text-[14px] font-semibold text-white hover:bg-brand-700"
          >
            Open Dashboard
          </Link>
          <Link
            href="/explore"
            className="inline-flex min-h-[44px] items-center rounded-control border border-border bg-surface px-5 text-[14px] font-semibold text-brand-900 hover:bg-surface-muted"
          >
            Explore fields
          </Link>
          <Link
            href="/"
            className="inline-flex min-h-[44px] items-center rounded-control px-4 text-[14px] font-semibold text-brand-700 hover:bg-surface-muted"
          >
            Return home
          </Link>
        </div>
      </Card>
    </main>
  );
}
