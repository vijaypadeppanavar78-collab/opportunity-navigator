import Link from "next/link";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default function SafetyPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />

      <main id="main-content" className="mx-auto w-full max-w-content flex-1 px-4 py-10 sm:px-6 lg:px-8">
        <div className="max-w-3xl space-y-6">
          <h1 className="text-[32px] font-bold text-brand-900">
            Child Safety, Privacy &amp; Honest Guidance
          </h1>
          <p className="text-[17px] leading-[1.55] text-text-muted">
            Opportunity Navigator is built for students and families. Safety, privacy, and
            transparent information are foundational to every feature.
          </p>

          <div className="grid gap-4">
            <Card>
              <CardHeader>
                <CardTitle>Private student accounts</CardTitle>
              </CardHeader>
              <CardDescription>
                Student profiles, followed interests, reflections, and progress are private by default.
                We collect only minimal information required for the active feature and avoid collecting
                exact home addresses or public phone numbers.
              </CardDescription>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Guardian involvement &amp; moderated contact</CardTitle>
              </CardHeader>
              <CardDescription>
                There is no unmoderated adult-to-minor direct messaging. Mentor and provider
                connections require verified provider status and guardian-mediated approval.
              </CardDescription>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Source-backed opportunities &amp; no false promises</CardTitle>
              </CardHeader>
              <CardDescription>
                We never guarantee admissions, funding, scholarships, or selection. Verified listings
                include their official source and last-checked date, and expired items are marked clearly.
              </CardDescription>
            </Card>
          </div>

          <div className="pt-2">
            <Link
              href="/"
              className="inline-flex min-h-[44px] items-center rounded-control border border-border bg-surface px-4 text-[14px] font-semibold text-brand-900 hover:bg-surface-muted"
            >
              Back to home
            </Link>
          </div>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
