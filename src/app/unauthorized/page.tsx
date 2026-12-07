import Link from "next/link";
import { ShieldAlert } from "lucide-react";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { Card } from "@/components/ui/card";

export default function UnauthorizedPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main
        id="main-content"
        className="mx-auto flex w-full max-w-content flex-1 items-center justify-center px-4 py-12"
      >
        <Card className="max-w-lg space-y-4 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-danger-bg text-danger">
            <ShieldAlert className="h-6 w-6" aria-hidden="true" />
          </div>
          <h1 className="text-[24px] font-bold text-brand-900">
            Access not permitted
          </h1>
          <p className="text-[15px] text-text-muted">
            Your account role does not have permission to view this page.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <Link
              href="/dashboard"
              className="inline-flex min-h-[44px] items-center rounded-control bg-brand-900 px-5 text-[14px] font-semibold text-white hover:bg-brand-700"
            >
              Go to my area
            </Link>
            <Link
              href="/"
              className="inline-flex min-h-[44px] items-center rounded-control border border-border bg-surface px-5 text-[14px] font-semibold text-brand-900 hover:bg-surface-muted"
            >
              Return home
            </Link>
          </div>
        </Card>
      </main>
      <SiteFooter />
    </div>
  );
}
