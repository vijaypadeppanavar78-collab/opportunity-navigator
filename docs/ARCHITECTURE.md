# Architecture Document — Opportunity Navigator

**Document:** `ARCHITECTURE.md`  
**Version:** 1.0  
**Date:** 25 November 2026

---

## 1. Architecture Principles

1. **Data-driven fields:** Categories, interests, roadmaps, and opportunities are managed as database records.
2. **Modular monolith for MVP:** One Next.js App Router application with clearly separated domain modules.
3. **Server-authoritative business logic:** Permissions, consent, matching, publishing, and notifications are enforced server-side.
4. **Child safety by design:** Guardian relationships, consent records, moderated contact, and minimal data collection.
5. **Source-aware opportunity data:** Every real opportunity includes a source, status, verification reviewer, and last-checked date.
6. **Persistent user journey:** Interests, activities, saved opportunities, and notifications persist in PostgreSQL.

## 2. Technology Stack

- **Language:** TypeScript (strict mode)
- **Framework:** Next.js (App Router) + React
- **Styling:** Tailwind CSS + accessible primitives (Radix / shadcn-style UI primitives)
- **Forms & Validation:** React Hook Form + Zod
- **Database & Auth:** PostgreSQL + Supabase (Auth, PostgreSQL with RLS, Storage)
- **Testing:** Vitest + React Testing Library + Playwright

## 3. Repository Structure

```text
src/
  app/
    (public)/        # Public landing, explore, opportunities, safety
    (auth)/          # Login, signup, verify, reset-password, consent
    (app)/           # Student dashboard, journey, roadmaps, saved, notifications, profile
    (parent)/        # Parent dashboard, children, consent, mentor-requests, settings
    (mentor)/        # Mentor/provider portal
    (admin)/         # Admin verification, moderation, audit
    api/             # Server route handlers & health check
  components/        # Reusable UI primitives, layout, feedback states
  features/          # Domain modules (auth, profiles, interests, etc.)
  server/            # Services, repositories, policies, validators
  lib/               # Supabase clients, auth helpers, config, errors, logging, security
  types/             # Domain, API, and database types
  config/            # Site, navigation, feature flags
supabase/
  migrations/        # Versioned SQL migrations and RLS policies
tests/
  unit/
  integration/
  e2e/
```

## 4. Security & Authorization Boundaries

- Never expose `SUPABASE_SERVICE_ROLE_KEY` or secrets to client code.
- Enforce authentication, role checks, guardian-child relationship checks, and RLS server-side on every protected operation.
- Support roles: `student`, `guardian`, `mentor`, `provider`, `admin`, `moderator`.
