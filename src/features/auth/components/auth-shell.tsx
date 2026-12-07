import * as React from "react";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { Card } from "@/components/ui/card";

export function AuthShell({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main
        id="main-content"
        className="mx-auto flex w-full max-w-content flex-1 items-center justify-center px-4 py-8 sm:px-6 sm:py-12"
      >
        <div className="w-full max-w-md space-y-6">
          <div className="space-y-2 text-center">
            <h1 className="text-[28px] font-bold leading-[1.2] text-brand-900 sm:text-[32px]">
              {title}
            </h1>
            <p className="text-[15px] leading-[1.5] text-text-muted">{subtitle}</p>
          </div>
          <Card>{children}</Card>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
