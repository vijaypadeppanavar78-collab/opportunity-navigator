import Link from "next/link";
import { siteConfig } from "@/config/site";

export function SiteFooter() {
  return (
    <footer className="border-t border-border bg-surface">
      <div className="mx-auto flex max-w-content flex-col gap-6 px-4 py-8 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
        <div className="space-y-1">
          <p className="text-[15px] font-semibold text-brand-900">
            {siteConfig.name}
          </p>
          <p className="text-[14px] text-text-muted">{siteConfig.tagline}</p>
        </div>
        <div className="flex flex-wrap items-center gap-4 text-[14px] text-text-muted">
          <Link href="/safety" className="hover:text-brand-900">
            Child Safety &amp; Privacy
          </Link>
          <Link href="/login" className="hover:text-brand-900">
            Sign in
          </Link>
          <Link href="/signup" className="hover:text-brand-900">
            Create account
          </Link>
        </div>
      </div>
    </footer>
  );
}
