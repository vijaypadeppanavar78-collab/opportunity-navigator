"use client";

import * as React from "react";
import Link from "next/link";
import { Compass, Menu, X } from "lucide-react";
import { publicNavigation } from "@/config/navigation";
import { siteConfig } from "@/config/site";
import { Badge } from "@/components/ui/badge";

export function SiteHeader({
  isAuthenticated = false,
}: {
  isAuthenticated?: boolean;
}) {
  const [mobileOpen, setMobileOpen] = React.useState(false);

  return (
    <header className="border-b border-border bg-surface">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-control focus:bg-brand-900 focus:px-4 focus:py-2 focus:text-white"
      >
        Skip to main content
      </a>

      <div className="mx-auto flex max-w-content items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
        <Link
          href="/"
          className="flex min-h-[44px] items-center gap-2.5 text-brand-900 hover:text-brand-700"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-control bg-brand-900 text-white">
            <Compass className="h-5 w-5" aria-hidden="true" />
          </span>
          <span className="text-[17px] font-bold tracking-tight">
            {siteConfig.name}
          </span>
        </Link>

        <nav aria-label="Primary navigation" className="hidden items-center gap-2 md:flex">
          {publicNavigation.map((item) =>
            item.enabled ? (
              <Link
                key={item.href}
                href={item.href}
                className="inline-flex min-h-[44px] items-center rounded-control px-3 text-[14px] font-semibold text-text hover:bg-surface-muted"
              >
                {item.label}
              </Link>
            ) : (
              <span
                key={item.href}
                aria-disabled="true"
                title={`Planned for ${item.phaseNote ?? "a later phase"}`}
                className="inline-flex min-h-[44px] cursor-not-allowed items-center gap-1.5 rounded-control px-3 text-[14px] font-medium text-text-subtle"
              >
                {item.label}
                {item.phaseNote ? (
                  <Badge tone="neutral">{item.phaseNote}</Badge>
                ) : null}
              </span>
            )
          )}
        </nav>

        <div className="hidden items-center gap-2 md:flex">
          {isAuthenticated ? (
            <Link
              href="/dashboard"
              className="inline-flex min-h-[44px] items-center rounded-control bg-brand-900 px-4 text-[14px] font-semibold text-white hover:bg-brand-700"
            >
              Go to Dashboard
            </Link>
          ) : (
            <>
              <Link
                href="/login"
                className="inline-flex min-h-[44px] items-center rounded-control border border-border bg-surface px-4 text-[14px] font-semibold text-brand-900 hover:bg-surface-muted"
              >
                Sign in
              </Link>
              <Link
                href="/signup"
                className="inline-flex min-h-[44px] items-center rounded-control bg-brand-900 px-4 text-[14px] font-semibold text-white hover:bg-brand-700"
              >
                Create account
              </Link>
            </>
          )}
        </div>

        <button
          type="button"
          aria-expanded={mobileOpen}
          aria-controls="mobile-nav"
          aria-label={mobileOpen ? "Close menu" : "Open menu"}
          onClick={() => setMobileOpen((prev) => !prev)}
          className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-control border border-border text-brand-900 hover:bg-surface-muted md:hidden"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {mobileOpen ? (
        <div id="mobile-nav" className="border-t border-border bg-surface px-4 py-4 md:hidden">
          <nav aria-label="Mobile navigation" className="flex flex-col gap-1">
            {publicNavigation.map((item) =>
              item.enabled ? (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className="flex min-h-[44px] items-center rounded-control px-3 text-[15px] font-semibold text-text hover:bg-surface-muted"
                >
                  {item.label}
                </Link>
              ) : (
                <div
                  key={item.href}
                  aria-disabled="true"
                  className="flex min-h-[44px] items-center justify-between rounded-control px-3 text-[15px] text-text-subtle"
                >
                  <span>{item.label}</span>
                  {item.phaseNote ? (
                    <Badge tone="neutral">{item.phaseNote}</Badge>
                  ) : null}
                </div>
              )
            )}
            <div className="mt-3 flex flex-col gap-2 border-t border-border pt-3">
              {isAuthenticated ? (
                <Link
                  href="/dashboard"
                  onClick={() => setMobileOpen(false)}
                  className="flex min-h-[44px] items-center justify-center rounded-control bg-brand-900 px-4 text-[14px] font-semibold text-white"
                >
                  Go to Dashboard
                </Link>
              ) : (
                <>
                  <Link
                    href="/login"
                    onClick={() => setMobileOpen(false)}
                    className="flex min-h-[44px] items-center justify-center rounded-control border border-border bg-surface px-4 text-[14px] font-semibold text-brand-900"
                  >
                    Sign in
                  </Link>
                  <Link
                    href="/signup"
                    onClick={() => setMobileOpen(false)}
                    className="flex min-h-[44px] items-center justify-center rounded-control bg-brand-900 px-4 text-[14px] font-semibold text-white"
                  >
                    Create account
                  </Link>
                </>
              )}
            </div>
          </nav>
        </div>
      ) : null}
    </header>
  );
}
