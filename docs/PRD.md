# Product Requirements Document (PRD) — Opportunity Navigator

**Product tagline:** Every Interest Deserves a Direction.  
**Version:** 1.0  
**Date:** 25 November 2026  
**Prepared for:** Opportunity Navigator — Atria Societal Impact Project (ASIP)

---

## 1. Executive Summary

Opportunity Navigator is a child-centred interest discovery, guided exploration and opportunity navigation platform.

Core journey: **Discover → Explore → Understand → Try → Learn → Get Guidance → Find Opportunities → Reflect → Continue or Explore Further**

## 2. Intended Users & Roles

- **Student / child explorer:** Browse interests, view age/grade-aware roadmaps, try beginner activities, follow interests, save opportunities, request guardian-mediated mentor guidance.
- **Parent / guardian:** Create/link child profiles, manage consent, review child interests and progress, approve/decline mentor requests, manage privacy/notifications.
- **Mentor / instructor / opportunity provider:** Submit professional profile and credentials for verification, submit opportunities for admin review, respond to guardian-mediated enquiries.
- **Administrator / content moderator:** Manage categories, field content, roadmaps, opportunity verification, mentor verification, user reports, and audit logs.
- **NGO / school / programme partner:** Support supervised exploration sessions and view aggregated anonymized insights only where lawfully permitted.

## 3. Core Functional Requirements (P0 MVP)

- **Accounts & Onboarding (FR-001–FR-005):** Secure sign-in/sign-out, role-based access (`student`, `guardian`, `mentor`, `provider`, `admin`), guardian-mediated child profile creation & consent, minimal profile data, editable preferences.
- **Explore & Field Content (FR-008–FR-012):** Searchable categories (sports, music, creative arts, technology, performing arts, gaming industry, entrepreneurship, academics, trades), field detail pages, follow/unfollow interests, admin-managed taxonomy.
- **Roadmaps & Activities (FR-014–FR-017):** Beginner-friendly roadmaps with steps/activities, completion tracking, private reflections.
- **Opportunities (FR-020–FR-025, FR-028–FR-031):** Searchable directory with filters, verified source/date/eligibility metadata, save/follow, clear expiry/unverified states, Khelo India info strictly from verified sources with no funding/selection guarantees.
- **Mentors & Safe Contact (FR-033–FR-037):** Admin-verified mentor profiles, guardian-mediated mentor request flow, no unmoderated direct messaging or exposed child contact details, report/block moderation.
- **My Journey & Recommendations (FR-039–FR-043):** Persistent exploration history, explainable related-interest suggestions without overwriting original interests, truthful empty states.
- **Notifications (FR-045–FR-048, FR-050):** In-app deduplicated notifications for newly verified matching opportunities and guardian alerts.
- **Parent & Admin Dashboards (FR-051–FR-059):** Guardian oversight/approvals; admin operational queues, verification workflows, moderation, and audit logs.
