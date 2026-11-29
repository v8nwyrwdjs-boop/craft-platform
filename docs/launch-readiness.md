# CRAFT — launch readiness

This document separates what exists in code from what must be verified operationally. A successful Preview build is not a production launch approval.

## Current state

- [x] Public website, directions catalogue, product concepts and formats page.
- [x] Student registration, login and password-reset flows implemented with Supabase Auth.
- [x] Student projects, learning progress and text assignment submissions.
- [x] Basic admin/mentor workspace with manual enrollment and assignment review.
- [x] Responsive styles across public pages, authentication, dashboard, learning and admin.
- [x] Search metadata, social metadata, environment-aware robots rules and a conditional sitemap.
- [x] Security helper tests run as part of every build.
- [x] One shared curriculum source defines all six modules, 18 lessons, practical tasks and expected deliverables.
- [x] Server actions validate lesson IDs against the actual six-module curriculum.
- [x] Database constraints and regression tests protect the canonical curriculum identifiers.
- [x] Static regression checks cover RLS enablement, owner-scoped reads, trusted staff roles and restricted review updates.
- [x] Preview build for commit `1d46b9000d642f99a4f08d488f1caa45fa1decbe` completed successfully; all 17 automated tests passed, TypeScript completed, and 16 static pages were generated. Preview: `https://craft-platform-31eqfds11-v8nwyrwdjs-boop.vercel.app`.
- [ ] Verify the latest documentation-only follow-up Preview build before handing off.

## Required before inviting real students

### Identity, database and access

- [ ] Register a dedicated test student and verify email confirmation, login, logout and password reset.
- [ ] Confirm the deployed Supabase project is the intended environment.
- [ ] Apply `supabase/schema.sql` and every migration in order, including `202611180001_enforce_curriculum_integrity.sql` and `202611180002_staff_read_enrollments.sql`; record the applied migration state. Then run `supabase/checks/verify-setup.sql`: every row must read `ok` (the admin row turns `ok` once a role is granted).
- [ ] After reviewing any existing rows, validate the new curriculum constraints with `ALTER TABLE ... VALIDATE CONSTRAINT`.
- [ ] Test RLS with separate student, mentor and admin accounts.
- [ ] Verify that a student cannot read another student's projects, progress, submissions or feedback.
- [ ] Verify that mentor/admin privileges are limited to the intended actions.
- [ ] Verify SMTP delivery and sender-domain authentication.

### Learning quality and operations

- [ ] Complete a methodical edit of all lessons, tasks and evaluation criteria.
- [ ] Define what counts as a completed stage and what evidence the learner must submit.
- [ ] Define mentor availability, communication channel, review workflow and realistic response expectations.
- [ ] Test the full student journey from registration to mentor feedback.
- [ ] Decide how support requests, refunds and account/data requests will be handled.

### Mobile and accessibility

- [ ] Test on real iOS Safari and Android Chrome devices.
- [ ] Complete the viewport matrix in `docs/CRAFT-MOBILE-QUALITY-GATE.md`.
- [ ] Check keyboard behavior, safe areas, orientation, long content and slow network conditions.
- [ ] Run keyboard-only and reduced-motion checks.
- [ ] Confirm no horizontal overflow or clipped primary actions on supported widths.

## First run on the real Supabase (owner steps)

The agent has no access to the owner's Supabase or Vercel settings, so these steps are the owner's. None of them needs a paid service.

1. **Environment.** Vercel, Settings, Environment Variables, Preview: `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (Supabase, Project Settings, API). The app never uses the service-role key: do not put it in Vercel, the repository or a chat.
2. **Database in one paste.** SQL Editor: paste `supabase/setup-all.sql` (schema, every migration in name order, then the read-only check; built by `node scripts/build-setup-sql.mjs`, kept in step by a test), then Run. The editor warns about `drop policy`: confirm. Every part is repeatable (checked on Postgres WASM on a fresh database and on a second run). The last statement prints a table; every row must read `ok`.
3. **Test accounts.** Authentication, Users, Add user, Create new user, with Auto Confirm User on: one admin, one test student. This avoids the e-mail link flow (dashboard wording may differ).
4. **Role.** In the SQL Editor run `update auth.users set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb) || '{"role":"admin"}'::jsonb where email = '<address in lower case>';` (`mentor` for a mentor). Sign out and sign in again: row-level security reads the role from the session token.
5. **E-mail links** (only for self-registration and password reset). Authentication, URL Configuration: Site URL is the stable Preview address, Redirect URLs `https://craft-platform-*-v8nwyrwdjs-boop.vercel.app/**`. Without `NEXT_PUBLIC_SITE_URL` the app builds callback links from the deployment's own `VERCEL_URL` (`lib/site-url.ts`), so every Preview has its own host and a pattern is needed.
6. **Smoke test.** Admin: `/admin/guide` shows the chat state. Student: request a product in the catalogue. Admin: activate it in `/admin/requests`, open the chat on `/messages`. Both sides send a message. Record the date and the verify result here.

## Required before commercial launch

- [ ] Approve final programme contents, deliverables and format boundaries.
- [ ] Approve public pricing, payment terms, cancellation and refund rules.
- [ ] Obtain appropriate legal review for terms, privacy notice and required consents in target markets.
- [ ] Configure a canonical HTTPS domain in `NEXT_PUBLIC_SITE_URL`; verify canonical metadata and `/sitemap.xml`.
- [ ] Choose and implement a payment provider with verified server-side webhooks.
- [ ] Implement paid enrollment, revocation, refunds and payment history.
- [ ] Verify transactional email, monitoring, backups and incident handling.
- [ ] Complete a production security and privacy review.

## Release guardrails

- Preview is for validation, not a promise that every integration is live.
- Never publish invented testimonials, student outcomes, case studies or guarantees.
- Do not publish a response-time promise until the mentor operation can reliably meet it.
- Do not sell CRAFT CLUB until its schedule, content and delivery capacity are confirmed.
- Do not treat done-for-you development as a higher tier of education; it is a separate service with its own scope and agreement.
- Production deployment, merging to `main`, paid services and commercial activation require explicit owner approval.
