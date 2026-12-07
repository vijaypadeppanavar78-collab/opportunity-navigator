"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Bell,
  Bookmark,
  Bot,
  Compass,
  LayoutDashboard,
  Map as MapIcon,
  Menu,
  Route,
  Sparkles,
  User,
  Users,
  X,
} from "lucide-react";
import { SiteFooter } from "@/components/layout/site-footer";
import { Badge } from "@/components/ui/badge";
import { studentNavigation, type NavIconKey } from "@/config/navigation";
import { siteConfig } from "@/config/site";
import { SignOutButton } from "@/features/auth/components/sign-out-button";
import { cn } from "@/lib/utils/cn";

const NAV_ICONS: Record<NavIconKey, React.ComponentType<{ className?: string }>> = {
  dashboard: LayoutDashboard,
  explore: Compass,
  pathways: Route,
  journey: MapIcon,
  opportunities: Sparkles,
  mentors: Users,
  saved: Bookmark,
  assistant: Bot,
  notifications: Bell,
  profile: User,
};

export function AppShell({
  displayName,
  children,
}: {
  displayName: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-control focus:bg-brand-900 focus:px-4 focus:py-2 focus:text-white"
      >
        Skip to main content
      </a>

      <header className="sticky top-0 z-30 border-b border-border bg-surface">
        <div className="mx-auto flex max-w-content items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              aria-expanded={mobileMenuOpen}
              aria-controls="student-mobile-nav"
              aria-label={mobileMenuOpen ? "Close navigation menu" : "Open navigation menu"}
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-control border border-border text-brand-900 hover:bg-surface-muted lg:hidden"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>

            <Link
              href="/dashboard"
              className="flex min-h-[44px] items-center gap-2.5 text-brand-900 hover:text-brand-700"
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-control bg-brand-900 text-white">
                <Compass className="h-5 w-5" aria-hidden="true" />
              </span>
              <span className="text-[16px] font-bold tracking-tight sm:text-[17px]">
                {siteConfig.name}
              </span>
            </Link>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/notifications"
              aria-label="Notifications"
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-control border border-border bg-surface text-brand-900 hover:bg-surface-muted"
            >
              <Bell className="h-5 w-5" aria-hidden="true" />
            </Link>
            <Link
              href="/profile"
              className="hidden min-h-[44px] items-center gap-2 rounded-control border border-border bg-surface px-3 text-[14px] font-semibold text-brand-900 hover:bg-surface-muted sm:inline-flex"
            >
              <User className="h-4 w-4" aria-hidden="true" />
              <span className="max-w-[140px] truncate">{displayName}</span>
            </Link>
            <div className="hidden sm:block">
              <SignOutButton variant="ghost" />
            </div>
          </div>
        </div>

        {mobileMenuOpen ? (
          <div
            id="student-mobile-nav"
            className="border-t border-border bg-surface px-4 py-4 lg:hidden"
          >
            <nav aria-label="Student mobile navigation" className="flex flex-col gap-1">
              {studentNavigation.map((item) => {
                const Icon = item.icon ? NAV_ICONS[item.icon] : Compass;
                const isActive =
                  pathname === item.href || pathname.startsWith(`${item.href}/`);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    aria-current={isActive ? "page" : undefined}
                    onClick={() => setMobileMenuOpen(false)}
                    className={cn(
                      "flex min-h-[44px] items-center justify-between rounded-control px-3 text-[15px] font-semibold transition-colors",
                      isActive
                        ? "bg-brand-100 text-brand-900"
                        : "text-text hover:bg-surface-muted"
                    )}
                  >
                    <span className="flex items-center gap-2.5">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                      <span>{item.label}</span>
                    </span>
                    {item.phaseNote ? (
                      <Badge tone="neutral">{item.phaseNote}</Badge>
                    ) : null}
                  </Link>
                );
              })}
              <div className="mt-3 border-t border-border pt-3 sm:hidden">
                <SignOutButton variant="secondary" />
              </div>
            </nav>
          </div>
        ) : null}
      </header>

      <div className="mx-auto flex w-full max-w-content flex-1 gap-8 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
        <aside className="hidden w-60 shrink-0 lg:block">
          <nav
            aria-label="Student navigation"
            className="sticky top-24 flex flex-col gap-1"
          >
            {studentNavigation.map((item) => {
              const Icon = item.icon ? NAV_ICONS[item.icon] : Compass;
              const isActive =
                pathname === item.href || pathname.startsWith(`${item.href}/`);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={isActive ? "page" : undefined}
                  className={cn(
                    "flex min-h-[44px] items-center justify-between rounded-control px-3 text-[14px] font-semibold transition-colors",
                    isActive
                      ? "bg-brand-100 text-brand-900"
                      : "text-text-muted hover:bg-surface-muted hover:text-text"
                  )}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                    <span>{item.label}</span>
                  </span>
                  {item.phaseNote ? (
                    <Badge tone="neutral">{item.phaseNote}</Badge>
                  ) : null}
                </Link>
              );
            })}
          </nav>
        </aside>

        <main id="main-content" className="min-w-0 flex-1">
          {children}
        </main>
      </div>

      <SiteFooter />
    </div>
  );
}
