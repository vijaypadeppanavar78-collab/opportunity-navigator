import Link from "next/link";
import { Compass, ShieldCheck, Sparkles, Trophy, Music, Code2, Gamepad2, Palette } from "lucide-react";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { Badge } from "@/components/ui/badge";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

const explorationAreas = [
  {
    name: "Sports & Athletics",
    description: "Football, cricket, athletics, fitness habits, and verified public training pathways.",
    icon: Trophy,
  },
  {
    name: "Music & Performing Arts",
    description: "Singing, instruments, dance, theatre, and safe beginner practice routines.",
    icon: Music,
  },
  {
    name: "Visual Arts & Design",
    description: "Drawing, illustration, photography, storytelling, and creative making.",
    icon: Palette,
  },
  {
    name: "Coding & Technology",
    description: "Programming, robotics, engineering concepts, and hands-on beginner projects.",
    icon: Code2,
  },
  {
    name: "Gaming Industry",
    description: "Game design, development, animation, audio, testing, and responsible esports.",
    icon: Gamepad2,
  },
  {
    name: "Academic & Entrepreneurial Paths",
    description: "Science, commerce, trades, small projects, and balanced future possibilities.",
    icon: Sparkles,
  },
];

export default function HomePage() {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />

      <main id="main-content" className="flex-1">
        <section className="mx-auto max-w-content px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
          <div className="max-w-3xl space-y-6">
            <Badge tone="brand">Every Interest Deserves a Direction</Badge>
            <h1 className="text-[32px] font-bold leading-[1.12] tracking-tight text-brand-900 sm:text-[40px]">
              Explore your interests safely, at your own pace.
            </h1>
            <p className="text-[17px] leading-[1.55] text-text-muted">
              Opportunity Navigator helps students and families understand what different fields
              involve, try age-appropriate beginner activities, and find verified opportunities—without
              forcing an early career decision.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Link
                href="/signup"
                className="inline-flex min-h-[48px] items-center rounded-cta bg-brand-900 px-6 text-[14px] font-semibold text-white hover:bg-brand-700"
              >
                Create an account
              </Link>
              <Link
                href="/login"
                className="inline-flex min-h-[48px] items-center rounded-cta border border-border bg-surface px-6 text-[14px] font-semibold text-brand-900 hover:bg-surface-muted"
              >
                Sign in
              </Link>
              <Link
                href="/safety"
                className="inline-flex min-h-[48px] items-center rounded-cta px-4 text-[14px] font-semibold text-brand-700 hover:bg-surface-muted"
              >
                How we protect students
              </Link>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-content px-4 pb-12 sm:px-6 lg:px-8">
          <div className="mb-6 space-y-2">
            <h2 className="text-[24px] font-bold text-brand-900">
              Many ways to explore
            </h2>
            <p className="max-w-2xl text-[16px] text-text-muted">
              Every field can be explored as a hobby, a learning journey, or a future pathway.
              Interactive exploration and verified opportunity directories unlock across upcoming phases.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {explorationAreas.map((area) => {
              const Icon = area.icon;
              return (
                <Card key={area.name}>
                  <CardHeader>
                    <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-control bg-brand-100 text-brand-700">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <CardTitle>{area.name}</CardTitle>
                  </CardHeader>
                  <CardDescription>{area.description}</CardDescription>
                </Card>
              );
            })}
          </div>
        </section>

        <section className="mx-auto max-w-content px-4 pb-16 sm:px-6 lg:px-8">
          <Card className="border-brand-100 bg-brand-100/40">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div className="max-w-2xl space-y-2">
                <div className="flex items-center gap-2 text-brand-900">
                  <ShieldCheck className="h-5 w-5 text-brand-700" aria-hidden="true" />
                  <h2 className="text-[20px] font-bold">Built for child safety and honest guidance</h2>
                </div>
                <p className="text-[14px] leading-[1.55] text-text-muted">
                  Student profiles stay private by default. There is no unrestricted adult-to-minor
                  messaging, no guaranteed selection or career claims, and every verified listing shows
                  its source and last-checked date.
                </p>
              </div>
              <Link
                href="/safety"
                className="inline-flex min-h-[44px] shrink-0 items-center gap-2 rounded-control border border-border bg-surface px-4 text-[14px] font-semibold text-brand-900 hover:bg-surface-muted"
              >
                <Compass className="h-4 w-4" aria-hidden="true" />
                Read safety commitment
              </Link>
            </div>
          </Card>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
