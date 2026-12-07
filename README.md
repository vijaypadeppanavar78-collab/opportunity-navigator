# Opportunity Navigator

> *Every Interest Deserves a Direction.*

Opportunity Navigator is a child-centred interest discovery, guided exploration, and opportunity navigation platform built with Next.js App Router, TypeScript (strict), Tailwind CSS, and Supabase (Auth + PostgreSQL + RLS).

## Documentation

- [Product Requirements (PRD)](./docs/PRD.md)
- [Architecture](./docs/ARCHITECTURE.md)
- [Engineering Rules](./docs/RULES.md)
- [Project Phases](./docs/PHASES.md)
- [Design System](./docs/DESIGN.md)
- [Project Memory](./docs/MEMORY.md)

## Getting Started

1. **Install dependencies**

   ```bash
   npm install
   ```

2. **Configure environment variables**

   Copy `.env.example` to `.env.local` and fill in your Supabase project details:

   ```bash
   cp .env.example .env.local
   ```

   Required for Phase 1+ authentication and database persistence:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY` (server-only)

3. **Run database migrations**

   Apply the SQL migrations in `supabase/migrations/` to your Supabase PostgreSQL instance via the Supabase CLI (`supabase db push`) or SQL Editor.

4. **Start development server**

   ```bash
   npm run dev
   ```

## Quality Checks

- `npm run lint` — ESLint checks
- `npm run typecheck` — TypeScript strict check
- `npm run test` — Vitest unit & integration tests
- `npm run build` — Next.js production build
- `npm run ci` — Runs lint, typecheck, tests, and build sequentially
- `npm run test:e2e` — Playwright end-to-end tests
