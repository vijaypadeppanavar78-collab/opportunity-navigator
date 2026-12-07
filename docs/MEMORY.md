# Opportunity Navigator — Project Memory & Handoff Document

**Version:** 1.1  
**Last updated:** 25 November 2026  
**Purpose:** Preserve the project's direction, decisions, documentation status, and next actions so work can continue consistently across sessions.

---

## 1. Project Overview

Opportunity Navigator is a student-oriented platform designed to help children and young people explore interests, develop skills, and discover possible future pathways beyond a narrow focus on conventional academic routes.

The platform helps students and families understand what they can explore, what skills or training may be useful, and which credible opportunities or support options may be available. It encourages exploration without pressuring students to choose a permanent career too early.

## 2. Areas the Platform Covers

- Sports and athletic pathways, including relevant Khelo India opportunities where verified.
- Singing, music, performing arts, visual arts, and other creative interests.
- Technology, digital skills, gaming and the gaming industry.
- Entrepreneurship, practical skills, vocational routes, and trades.
- Academic pathways and other education-related opportunities.
- Learning resources, instructors, mentors, events, competitions, programmes, and training options.

## 3. Product Principles

1. **Exploration first:** Do not force students to commit to a career choice prematurely.
2. **Age-appropriate guidance:** Recommendations and explanations suit the student's age and school stage.
3. **Balanced pathways:** Present academic, creative, sporting, technical, vocational, and entrepreneurial options respectfully.
4. **Credibility:** Opportunities require identifiable sources, review dates, eligibility details, and expiry/status tracking.
5. **No false promises:** AI must not invent opportunities, guarantee outcomes, or present unverified eligibility or funding claims as fact.
6. **Child safety and privacy:** Minimise personal data, use suitable guardian involvement, and avoid unmoderated adult–minor messaging.
7. **Incremental delivery:** Build in small, testable phases with clear exit criteria.
8. **Consistent design:** Maintain a welcoming, trustworthy, modern, exploratory visual style.

## 4. Documentation Register

| Document | Path | Purpose | Status |
|---|---|---|---|
| PRD | `docs/PRD.md` | Product requirements, audience, goals, features, and scope | Persisted in repository |
| Architecture | `docs/ARCHITECTURE.md` | Application flow, architecture, folder structure, and tech stack | Persisted in repository |
| Engineering Rules | `docs/RULES.md` | Validation, error handling, AI boundaries, security, child safety, testing | Persisted in repository |
| Project Phases | `docs/PHASES.md` | Authoritative phase-by-phase build order and exit criteria | Persisted in repository |
| Design System | `docs/DESIGN.md` | Canonical visual tokens, typography, spacing, and accessibility rules | Persisted in repository |
| Project Memory | `docs/MEMORY.md` | Continuity, decisions, status, open questions, and next steps | This document |

## 5. Resolved Decisions (25 November 2026)

- **Visual design source of truth:** Follow `docs/DESIGN.md` (`#F7F9FC` canvas, `#16324F` / `#245B78` / `#2D8195` brand/teal, `#FFB454` amber accent, `Inter` font) rather than the earlier warm ivory/terracotta note in PRD §13.1.
- **Build sequence:** Follow `docs/PHASES.md` (Phase 0 Foundation → Phase 1 Login → Phase 2 Dashboard → Phases 3–9).
- **Target age/grade handling:** Support age/grade bands (Early Primary, Middle School Grades 6–8, High School Grades 9–12) with minor safeguarding and guardian consent requirements by default.
- **Role & minor account model:** Phase 1 supports `student`, `guardian`, `mentor`, `provider`, and `admin` roles with server-side validation; guardian-student linking and consent gates are enforced before social/mentor or personalized features.
- **Navigation baseline:** `Dashboard`, `Explore`, `Pathways`, `My Journey`, `Opportunities`, `Saved`, and `Profile`, plus `Notifications`.
- **AI boundary:** Do not implement AI features before Phase 7; Phase 7 will enforce a server-side gateway and kill switch.

## 6. Current Status & Next Actions

- **Completed:**
  - **Phase 0 — Project Foundation:** Initialized Next.js 15 App Router + TypeScript strict + Tailwind CSS + self-hosted `@fontsource/inter` + canonical `design.md` tokens, Vitest + React Testing Library + Playwright config, GitHub Actions CI, structured error/logging utilities, and initial Supabase SQL migration + RLS (`supabase/migrations/202611250001_phase0_core_schema.sql`).
  - **Phase 1 — Login & Authentication:** Implemented Zod auth schemas, IP/action rate limiter, server-side Supabase session & PostgreSQL role validation, auth API routes (`/api/auth/signup`, `signin`, `signout`, `forgot-password`, `reset-password`, `deletion-request`), PKCE `/auth/callback`, responsive login/signup/forgot-password/reset-password/verify pages, protected role routes (`/dashboard`, `/profile`, `/parent`, `/mentor`, `/admin`, `/unauthorized`), and Phase 1 unit/integration/E2E tests.
  - **Phase 2 — Student Dashboard:** Implemented responsive `AppShell` navigation, user-scoped `dashboard-service.ts` + `GET /api/dashboard`, `notifications` SQL migration + RLS (`supabase/migrations/202611250002_phase2_notifications_foundation.sql`), Student Dashboard sections (Welcome, Account readiness, Starter next steps, Explore fields preview, My interests, Continue learning & My journey, Saved opportunities, Notifications with graceful degradation/retry), loading/error boundaries, `/notifications`, honest coming-soon routes (`/pathways`, `/opportunities`, `/saved-opportunities`), and Phase 2 isolation/UI/E2E tests.
  - **Phase 3 — Explore Fields & Interests:** Created data-driven taxonomy migration + seed (`supabase/migrations/202611250003_phase3_explore_interests.sql`) covering 10 categories (sports, music, performing arts, drawing/design/photography, coding/robotics, gaming industry, trades/making, entrepreneurship, academics, communication), `explore-service.ts` + `/api/explore`, `/api/explore/[slug]`, `/api/student/interests`, `/api/student/interests/[interestId]`, `/api/admin/interests`, `/explore` search/filter UI, `/explore/[slug]` detail page with separated recreational/learning/professional paths & review metadata, `/journey` interest manager, Dashboard sync, and Phase 3 tests.
  - **Phase 4 — Grade-Aware Pathways & Learning Guidance:** Created versioned roadmaps, steps, revision history, activity progress, and privacy-controlled reflections migration + RLS (`supabase/migrations/202611250004_phase4_pathways_progress.sql`) across `early_primary`, `middle_school`, and `high_school` for pilot interests (`football`, `singing`, `drawing-design`, `coding-robotics`, `game-design-development`), `pathway-service.ts` + `/api/pathways`, `/api/student/grade-band`, `/api/roadmap-progress`, `/api/roadmap-reflections`, `/pathways`, `/roadmap/[slug]`, Dashboard `continueLearning` sync, and Phase 4 tests.
  - **Phase 5 — Opportunity Catalogue & Tracking:** Created `opportunities`, `opportunity_verifications`, `saved_opportunities`, `user_reports`, and `admin_audit_logs` migration + RLS (`supabase/migrations/202611250005_phase5_opportunities.sql`) with an official Khelo India information listing (`https://kheloindia.gov.in/`, no endorsement/funding guarantee) and clearly labeled sample/demo + expired records, `opportunity-service.ts` + `/api/opportunities`, `/api/opportunities/[id]`, `/api/opportunities/[id]/save`, `/api/opportunities/[id]/report`, `/api/provider/opportunities` (always `submitted`), `/api/admin/opportunities/[id]/verify` (admin-only verification + audit + deduplicated follower notifications), `/opportunities`, `/opportunities/[id]`, `/saved-opportunities`, Dashboard sync, and Phase 5 tests.
  - **Phase 6 — Providers, Instructors, Mentors & Safe Connections:** Created `mentor_profiles` (with `prevent_mentor_self_verification` trigger), `mentor_credentials`, `mentor_requests`, and `user_blocks` migration + RLS (`supabase/migrations/202611250006_phase6_mentors_safe_contact.sql`), `guardian-service.ts` + `mentor-service.ts`, verified `/mentors` & `/mentors/[id]` directory (with explicit verification scope & sponsored disclosures), guardian-mediated request/approval workflow (`/parent`, `/mentor`, `/api/mentor-requests`, `/api/parent/*`, `/api/mentor/*`), report/block & admin moderation endpoints (`/api/admin/mentors/[id]/verify`, `/api/admin/reports/[id]/action`), and Phase 6 safety tests.
  - **Phase 7 — AI Guidance Assistant:** Created `platform_settings` (DB kill switch) and `ai_interaction_logs` migration + RLS (`supabase/migrations/202611250007_phase7_ai_assistant.sql`), `safety-guard.ts` (prompt injection, crisis helpline redirect, parent-hiding/contact refusal, talent-label/guarantee refusal, output validation), `retrieval.ts` (reviewed/verified non-sample records only), `ai-gateway.ts` (dual kill switch, allowlisted models, per-user rate limit, timeouts), `/api/ai/guidance`, `/api/admin/ai/kill-switch`, `/assistant` UI, and Phase 7 safety regression tests.
  - **Phase 8 — Admin, Moderation, Analytics & Operational Readiness:** Created `supabase/migrations/202611250008_phase8_admin_operations.sql` (report escalation fields, `data_export_requests`, `product_events`), `docs/OPERATIONS.md` (moderation SLA, backup/restore procedure, monitoring, incident response), `admin-service.ts` + `privacy-service.ts`, `/api/admin/overview`, `/api/admin/opportunities/expire-stale`, `/api/admin/reports/[id]/escalate`, `/api/account/export`, interactive `/admin` console, `/profile` data export button, and Phase 8 tests.
- **Next concrete action:** Configure live Supabase credentials in `.env.local`, apply migrations `202611250001`–`202611250008`, and execute **Phase 9 — Pilot & Public Launch Readiness** checks (backups/restore test, legal/privacy review, pilot evaluation).

## 7. Update Log

| Date | Update | Notes |
|---|---|---|
| 25 Nov 2026 | Initial memory document | Summarized project direction and documentation status |
| 25 Nov 2026 | Phase 0 & Phase 1 built | Installed Node.js LTS & MinGit; persisted docs; scaffolded Next.js + Supabase schema/RLS; implemented Phase 1 authentication and role protection |
| 25 Nov 2026 | Phase 2 built | Added responsive `AppShell`, scoped Student Dashboard, notifications migration/RLS, coming-soon section routes, and Phase 2 tests |
| 25 Nov 2026 | Phase 3 built | Added data-driven Explore taxonomy migration, search/filter UI, field details with non-career pathways, student follow/update/unfollow persistence, admin taxonomy API, and Phase 3 tests |
| 25 Nov 2026 | Phase 4 built | Added grade-aware roadmaps, activity progress, private/guardian-shared reflections, revision history, Dashboard sync, and Phase 4 tests |
| 25 Nov 2026 | Phase 5 built | Added verified/sample-labeled opportunity directory, expiry handling, save/status tracking, reporting, provider submission, admin verification + match alerts, and Phase 5 tests |
| 25 Nov 2026 | Phase 6 built | Added verified mentor directory, guardian child-link & consent management, guardian-mediated mentor requests (zero unmoderated adult-minor messaging), block/report moderation, and Phase 6 tests |
| 25 Nov 2026 | Phase 7 built | Added server-side AI gateway, retrieval grounding, input/output safety guards, dual kill switch, `/assistant` UI, and Phase 7 safety regression tests |
| 25 Nov 2026 | Phase 8 built | Added operational `/admin` console, safeguarding escalation, stale-expiry sweep, privacy JSON export, `docs/OPERATIONS.md`, and Phase 8 tests |
