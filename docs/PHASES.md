# Opportunity Navigator — Project Phases

**File:** `phases.md`  
**Version:** 1.0  
**Purpose:** Build order, scope, dependencies, and completion criteria for the project.

This plan keeps the first releases small and testable. Phase 1 is Login. Phase 2 is Dashboard, as requested. Later phases build the core discovery and guidance product.

## Delivery rules

- Build and test one phase at a time. Do not start the next phase while critical acceptance criteria in the current phase are failing.
- Each phase must end with a working, deployable increment—not only UI mockups.
- Keep the app usable if AI or an external provider is unavailable.
- Do not show fake opportunity data as real. Use clearly labeled seed/demo data in development only.
- Child safety, privacy, authorization, and accessibility are cross-phase requirements, not “later” features.
- Keep the MVP a modular monolith. Do not introduce microservices without a documented need.
- Each phase requires a product review, technical review, test pass, and documented known issues.

---

## Phase 0 — Project foundation and setup
**Goal:** Establish a maintainable project before building user-facing features.

### Build
- Initialize the repository and agreed framework/toolchain.
- Configure TypeScript strict mode, linting, formatting, and environment variables.
- Set up design tokens, typography, spacing, responsive layout, and shared UI primitives.
- Set up database connection, migration workflow, and development seed strategy.
- Configure CI checks, test runners, error monitoring, and deployment environments.
- Create base application layout, not the full dashboard.
- Add README, architecture reference, `rules.md`, and this phase plan.

### Exit criteria
- A developer can install, run, test, and build the project from documented instructions.
- CI runs lint, typecheck, and tests.
- Secrets are not committed.
- A basic page deploys to a non-production environment.

---

## Phase 1 — Login and account access
**Goal:** A user can securely create an account, sign in, sign out, and recover access.

### Build
- Sign-up and sign-in UI.
- Sign-out.
- Password reset/recovery flow if password authentication is used.
- Session persistence and session expiry handling.
- Authentication provider integration.
- Server-side session validation.
- Basic account roles: student, guardian (if enabled), provider/mentor, admin.
- Protected-route handling.
- Safe auth error messages and rate limiting.
- Minimal profile setup required to create the account: display name and role; collect age/grade only when needed for the next feature and under the approved privacy flow.
- Account deletion/request flow and privacy notice entry point.
- Auth event logging without passwords, tokens, or sensitive form values.

### Do not build in this phase
- Full dashboard widgets.
- AI chat.
- Career recommendations.
- Mentor messaging.
- Opportunity applications.

### Exit criteria
- New user can register and verify/activate account according to the chosen auth provider.
- Existing user can sign in and sign out.
- Password recovery works, if applicable.
- Protected pages reject unauthenticated requests on the server.
- A student cannot access admin/provider routes by changing the URL.
- Session expiry returns the user to a safe sign-in state without losing a recoverable draft.
- Auth flow works on mobile and has accessible labels, keyboard support, and clear errors.
- Automated tests cover success, invalid credentials, expired session, duplicate account, and unauthorized role access.

---

## Phase 2 — Student dashboard
**Goal:** Give signed-in students a clear starting point and navigation into the product.

### Build
- Dashboard route and responsive layout.
- Student greeting using safe profile data.
- Main navigation to Explore, Pathways, Opportunities, Saved items, and Profile; routes may show “Coming soon” or empty states until their phases are complete.
- Dashboard sections:
  - Continue exploring (empty state until Explore is available).
  - Saved opportunities (empty state until Opportunities is available).
  - My interests (empty state until interest selection is available).
  - Recommended next step (curated/static placeholder only, clearly labeled; no fabricated AI recommendation).
- Profile completion indicator only for fields genuinely required by enabled features.
- Loading, empty, error, and retry states.
- Sign-out and account access to profile/privacy settings.
- Server-side data retrieval scoped to the current user.
- Responsive mobile-first dashboard and accessible navigation.

### Do not build in this phase
- Complex personalization.
- AI-generated plans.
- Provider contact or direct messaging.
- Opportunity matching before verified opportunity data exists.

### Exit criteria
- Signed-in student lands on the dashboard.
- Dashboard displays only the current user’s data.
- Empty states accurately explain what the student can do next.
- Dashboard remains functional if optional services fail.
- No sample content is presented as real opportunities.
- Tests cover dashboard access, user data isolation, loading/error/empty states, and mobile navigation.

---

## Phase 3 — Explore fields and interests
**Goal:** Let students discover a broad range of interests and fields without forcing a conventional career track.

### Build
- Field/category taxonomy managed as data.
- Explore landing page, category pages, search, and filters.
- Interest detail pages.
- Student can save, remove, and update interests.
- Categories include sports, arts, music, creative work, technology, gaming-industry roles, trades, entrepreneurship, academic fields, and other approved areas.
- Separate recreational, learning, and professional pathway labels where relevant.
- Content source, editor, and review metadata.

### Exit criteria
- Students can browse and search categories on mobile.
- Taxonomy can be updated without changing application code for every new field.
- Interest updates persist and appear on the dashboard.
- Content is reviewed and does not claim that every hobby must become a career.

---

## Phase 4 — Grade-aware pathways and learning guidance
**Goal:** Turn an interest into realistic, age-appropriate next steps.

### Build
- Pathway pages connected to fields and interests.
- Grade/age-band guidance.
- Beginner activities, practice routines, skills to learn, equipment/cost considerations, and milestones.
- “What this path involves” and “other related paths.”
- Clear distinction between curated guidance and personalized suggestions.
- Guardian/teacher discussion prompts for minors.
- Content review workflow and revision history.

### Exit criteria
- A student in a given grade sees suitable steps and language.
- Guidance avoids guarantees and deterministic talent labels.
- Each factual claim has an editorial source or is clearly framed as general guidance.
- Unsafe training or health advice is excluded or referred to qualified professionals.

---

## Phase 5 — Opportunity catalogue and tracking
**Goal:** Help students find real, current opportunities related to their interests.

### Build
- Opportunity listing, search, and filters.
- Opportunity detail page with organizer, eligibility, age/grade, dates, location/format, cost, source, verification status, and last-checked date.
- Save/unsave and application-status tracking.
- Expiry and re-verification workflows.
- Admin review before an opportunity is marked verified.
- Sports and government-supported programme records only when supported by official/credible sources, including Khelo India-related opportunities where applicable.
- Reporting and correction flow.

### Exit criteria
- No AI-created or unverified record is displayed as verified.
- Expired opportunities are hidden or visibly marked expired.
- Users can save opportunities and track their own status.
- Opportunity records include source and review metadata.
- The platform never promises eligibility, funding, admission, or selection.

---

## Phase 6 — Providers, instructors, mentors, and safe connections
**Goal:** Help students discover credible people or organizations who can explain and teach a pathway.

### Build
- Provider/mentor application and profile.
- Verification process and precise description of what verification means.
- Skills, experience, service format, location/online availability, and pricing where applicable.
- Guardian-visible contact/request flow for minors.
- Platform-mediated contact or supervised contact model.
- Report, block, moderation, suspension, and audit features.
- Provider availability and response expectations.

### Exit criteria
- No unmoderated adult-to-minor direct messaging.
- Providers cannot self-award a verified badge.
- Students’ personal contact details are not public by default.
- Reports can be reviewed and acted upon by authorized staff.
- Paid/sponsored placements are clearly disclosed.

---

## Phase 7 — AI guidance assistant
**Goal:** Use AI to make approved information easier to understand and navigate.

### Build
- Server-side AI gateway.
- Approved model/provider configuration.
- Retrieval from reviewed pathway and opportunity content.
- Age-aware language and response templates.
- Source links and last-verified metadata for factual opportunity answers.
- Input/output validation, moderation, rate limits, quotas, timeouts, and logging with privacy controls.
- AI fallback states and a kill switch.
- Safety regression test suite.
- Clear AI-generated guidance label.

### Exit criteria
- AI cannot create or verify opportunity records.
- AI cannot contact providers, submit applications, or share personal data without explicit permission and required guardian approval.
- AI does not guarantee success or label a child as talented/untalented.
- Prompt injection and malicious retrieved content tests pass.
- AI outage does not break Login, Dashboard, Explore, or opportunity browsing.
- Unsupported questions receive an honest limitation and safe next step.

---

## Phase 8 — Admin, moderation, analytics, and operational readiness
**Goal:** Make the platform maintainable and safe to operate.

### Build
- Admin dashboard and role-based access.
- Content and taxonomy management.
- Opportunity verification, expiry, and correction queues.
- Provider verification and suspension tools.
- User reports and safeguarding escalation workflow.
- Audit logs for privileged actions.
- Privacy, retention, deletion, and export workflows.
- Product analytics using data minimization.
- Backups, restore test, incident response, and support process.

### Exit criteria
- Admin actions are permission-checked and auditable.
- Moderation has a named owner and escalation procedure.
- Backups can be restored in a tested procedure.
- Privacy and safeguarding review is completed before public launch.
- Monitoring and alerting cover authentication, database, AI, and opportunity ingestion failures.

---

## Phase 9 — Pilot and public launch
**Goal:** Validate the product with a limited audience before broad release.

### Build / execute
- Closed pilot with selected students, guardians, educators, and providers.
- Usability tests across age/grade bands and devices.
- Review completion, retention, search quality, opportunity freshness, reports, and support requests.
- Fix critical safety, privacy, accessibility, and reliability issues.
- Load test expected traffic and review cost limits.
- Prepare support documentation, terms, privacy notice, and launch communications.

### Exit criteria
- No unresolved critical security or safeguarding issues.
- Core journeys pass on supported devices.
- Opportunity verification process is staffed and operational.
- AI cost and usage limits are configured.
- Rollback and feature-disable procedures are tested.
- Product owner signs off on pilot findings and launch readiness.

---

## Recommended MVP release boundary

1. Phase 0 — Foundation
2. Phase 1 — Login
3. Phase 2 — Dashboard
4. Phase 3 — Explore
5. A small, reviewed subset of Phase 4 — Pathway guidance
