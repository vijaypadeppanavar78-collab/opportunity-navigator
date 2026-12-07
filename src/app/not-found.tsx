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
        <div className="pt-2">
          <Link
            href="/"
            className="inline-flex min-h-[44px] items-center rounded-control bg-brand-900 px-5 text-[14px] font-semibold text-white hover:bg-brand-700"
          >
            Return home
          </Link>
        </div>
      </Card>
    </main>
  );
}
