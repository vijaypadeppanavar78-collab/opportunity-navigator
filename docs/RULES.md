# Opportunity Navigator — Engineering Rules

**File:** `rules.md`  
**Version:** 1.0  
**Status:** Project-wide engineering and product rules  
**Applies to:** Product, frontend, backend, database, AI, content, integrations, testing, deployment, and operations

---

## 1. Purpose

Opportunity Navigator helps students explore interests and possible pathways, understand next steps by age/grade, discover credible opportunities, and connect with suitable instructors, practitioners, mentors, or organizations.

It is a guidance and discovery platform. It is **not** an admissions authority, talent-certification service, guaranteed placement service, government-benefit authority, medical/psychological service, or substitute for a parent/guardian, qualified professional, or school.

## 2. Core product rules

1. Build for exploration across many fields—not only JEE, NEET, engineering, commerce, or arts.
2. Treat sports, performing arts, creative work, trades, technology, gaming-industry roles, entrepreneurship, and conventional careers as valid exploration categories.
3. Do not imply that every interest must become a career. Show hobby, recreational, learning, and professional pathways separately.
4. Give grade- and age-appropriate next steps.
5. Present pathways as possibilities, not predictions or guarantees.
6. Keep opportunity records source-backed, dated, and reviewable.
7. Clearly distinguish verified facts, platform-authored guidance, AI-generated explanations, and user-submitted claims.
8. Do not claim government affiliation, endorsement, funding, eligibility, or partnership unless an authorized source confirms it.
9. Make the next action clear: learn, practice, attend, apply, ask a guardian, or contact an approved provider.
10. Design for accessibility, safety, privacy, and low-bandwidth use from the beginning.

## 3. Repository & implementation rules

- Keep route components thin; business logic belongs in feature services.
- Do not put database queries directly in UI components.
- Do not call AI providers directly from browser code.
- Do not duplicate authorization rules across UI-only checks.
- Keep secrets, service credentials, and privileged database keys server-only.
- Never commit `.env` files, tokens, private keys, or production data.
- TypeScript strict mode enabled; avoid `any`.
- Validate all external input on client (UX) and server (security) using Zod.

## 4. Error handling rules

Use consistent error envelope:

```ts
type AppErrorResponse = {
  error: {
    code: string;
    message: string;       // Safe, user-facing message
    requestId?: string;
    fieldErrors?: Record<string, string[]>;
  };
};
```

- Every route and async UI state must handle loading, success, empty, and error states.
- Never expose stack traces, SQL errors, tokens, or private user records.
- Log unexpected server errors with a correlation/request ID.
- Retry only transient failures, with bounded retries and backoff.

## 5. AI boundaries & child safety

- All AI calls must pass through a server-side AI gateway with an explicit kill switch.
- AI must never guarantee success, label a child talented/untalented, invent opportunities/schemes, or contact adults on behalf of a minor.
- Do not allow unmoderated adult-to-minor direct messaging.
- Collect only data needed for the feature; keep student profiles private by default.
- Enforce server-side authorization and PostgreSQL RLS on every user/child record.

## 6. Decision rule

When speed conflicts with child safety, privacy, factual reliability, or authorization, choose safety and correctness.
