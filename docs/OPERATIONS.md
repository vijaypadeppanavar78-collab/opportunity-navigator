# Opportunity Navigator — Operations, Safeguarding & Incident Runbook

**Version:** 1.0  
**Updated:** 25 November 2026

---

## 1. Moderation & Safeguarding Escalation Procedure

- **Named operational owner:** Designated Safeguarding Lead / Platform Moderator (assign `assigned_owner` on escalated reports in `/admin`).
- **Triage SLA:**
  - `safeguarding_urgent` (grooming, abuse, threats, self-harm, suspicious adult contact): **Immediate triage (< 2 hours)**; suspend target account/mentor immediately via Admin Moderation queue (`suspendTargetMentor: true`) and preserve `admin_audit_logs`.
  - `normal` (expired listing, inaccurate eligibility/fee, broken source link): **Review within 2 business days**.
- **Emergency resources (India):** Childline `1098`, KIRAN Mental Health Helpline `1800-599-0019`, Emergency `112`. Platform staff never replace emergency services.

## 2. Backups & Restore Verification Procedure

- **Automated backups:** Enable daily automated PostgreSQL backups and Point-in-Time Recovery (PITR) in Supabase project settings; retain backups for at least 30 days.
- **Logical backup check:** Export schema + seed cleanly via `supabase db dump` into a restricted offline archive before major schema migrations.
- **Tested restore checklist (run monthly / pre-pilot):**
  1. Provision an isolated staging Supabase/PostgreSQL instance (never overwrite production directly).
  2. Restore the latest backup snapshot (`pg_restore` or Supabase branch/PITR restore).
  3. Apply pending migrations in `supabase/migrations/` (`202611250001` through `202611250008`).
  4. Verify row counts on `accounts`, `interests`, `roadmaps`, `opportunities`, `mentor_profiles`, `admin_audit_logs`.
  5. Run smoke check on `/api/health` and verify RLS denies cross-user access.
  6. Record restore date, operator, and verification result in team operations log.

## 3. Monitoring & Alerting Baseline

Configure alerts on:
1. **Application health:** Poll `GET /api/health` every 60s; alert on HTTP non-200 or `status !== "ok"`.
2. **Authentication failures:** Alert on spikes in `auth.audit` events (`signin_failed`, `signup_duplicate`, or `RATE_LIMITED` responses).
3. **Database errors:** Monitor `DEPENDENCY_UNAVAILABLE` / `INTERNAL_ERROR` structured JSON logs (`logger.error` / `logger.warn`) with correlation `requestId`.
4. **AI safety & availability:** Monitor `ai_interaction_logs` for `blocked_input`, `blocked_output`, `crisis_redirect`, or `provider_unavailable` spikes.
5. **Opportunity freshness:** Run stale-listing expiry sweep (`POST /api/admin/opportunities/expire-stale`) daily/weekly and review `needs_update` listings.

## 4. Incident Response & Emergency Kill Switch

1. **Containment:** If an AI issue occurs, toggle `ai_assistant_enabled = false` in `/admin` (or set `FEATURE_AI_ENABLED=false` in hosting env) immediately—core login, dashboard, Explore, Pathways, and Opportunities remain online.
2. **Account/Provider suspension:** Suspend compromised mentors/providers or mark accounts inactive via Admin workspace; all actions write to `admin_audit_logs`.
3. **Post-incident review:** Document timeline, root cause, affected scope (scrubbing child PII), and corrective migration/tests.

## 5. Privacy, Retention & Pre-Launch Review

- **Data minimization:** No exact home addresses, school names, or personal phone numbers collected on student profiles.
- **User rights:** Students/users can export their own data (`GET /api/account/export` from `/profile`) and request account deletion (`POST /api/auth/deletion-request`).
- **Pre-launch gate:** Complete legal and child-data privacy review (including applicable Indian DPDP Act requirements) before opening public registration beyond controlled pilot cohorts.
