# QA Audit (Phase 0)

Date: 2026-12-23 (local audit session)  
Branch/commit at start: `main` @ `9dcea0a` ("Add batch 2 blog posts, scheduler, and queue monitoring")  
Working tree at start: clean (`git status --short --branch` showed `## main...origin/main` only)

> Note: this audit was written after reading the codebase and before/while applying fixes in this session. Fixes made in this session are noted as "Fixed in this session" where applicable. Evidence for final state is in `docs/QA_REPORT.md`.

## Scope checked
- Backend: `backend/app.js`, `server.js`, `config.js`, `db.js`, `mailer.js`, `errorLog.js`, routes (`auth`, `otp`, `courses`, `bookings`, `certificates`, `payments`, `admin`, `adminBlog`, `blog`, `site`, `analytics`, `cms-*`, `media`, `staff`), middleware (`auth`, `permissions`, `rateLimit`), tests.
- Frontend: Next 16 app router (`frontend/app/*`), `next.config.ts`, `lib/api.ts`, `lib/auth.ts`, `contexts/AuthContext.tsx`, admin pages, public pages, PWA files.
- Mobile: `mobile/src/components/OtpInput.tsx`, `mobile/package.json`.
- Ops/docs: `DEPLOYMENT_CHECKLIST.md`, `DEPLOYMENT.md`, workflows, scripts.

## Route inventory (generated from code)

Generated with: `node -e "..."` over `backend/routes/*.js` (see command in session log). Mount points from `backend/app.js`.

| Mount | Route file | Method | Path | Auth/role |
|---|---|---:|---|---|
| /api/auth | auth.js | POST | /register | public (rate limited) |
| /api/auth | auth.js | POST | /verify-email | public (rate limited) |
| /api/auth | auth.js | POST | /resend-verification | authRequired |
| /api/auth | auth.js | POST | /reset-password | public (rate limited) |
| /api/auth | auth.js | POST | /login | public (rate limited) |
| /api/auth | auth.js | GET | /me | authRequired |
| /api/auth | auth.js | POST | /change-password | authRequired |
| /api/auth | auth.js | PATCH | /profile | authRequired |
| /api/auth | otp.js | POST | /send-otp | public (IP rate limit + per-email limit/cooldown) |
| /api/auth | otp.js | POST | /verify-otp | public (IP rate limit + attempts) |
| /api/courses | courses.js | GET | / | public |
| /api/courses | courses.js | GET | /:id/preview | public |
| /api/courses | courses.js | GET | /my/progress | authRequired |
| /api/courses | courses.js | GET | /:id | authRequired (enrolment check for content) |
| /api/courses | courses.js | POST | /:id/modules/:moduleId/complete | authRequired |
| /api/courses | courses.js | GET | /:id/assessment | authRequired |
| /api/courses | courses.js | POST | /:id/assessment | authRequired |
| /api/bookings | bookings.js | GET | /slots | authRequired |
| /api/bookings | bookings.js | POST | /slots | authRequired + adminOnly |
| /api/bookings | bookings.js | POST | / | authRequired |
| /api/bookings | bookings.js | GET | /me | authRequired |
| /api/bookings | bookings.js | DELETE | /:id | authRequired (owner/admin rules) |
| /api/certificates | certificates.js | GET | /me | authRequired |
| /api/certificates | certificates.js | GET | /verify/:id | public |
| /api/payments | payments.js | GET | /config | public |
| /api/payments | payments.js | GET | /me | authRequired |
| /api/payments | payments.js | POST | /order | authRequired |
| /api/payments | payments.js | POST | /verify | authRequired |
| /api/payments | payments.js | POST | /demo-confirm | authRequired |
| /api/payments | payments.js | POST | /webhook | Razorpay signature (no user auth) — **added this session** |
| /api/admin | admin.js | GET | /profile | adminOnly |
| /api/admin | admin.js | PATCH | /profile | adminOnly |
| /api/admin | admin.js | GET | /stats | adminOnly |
| /api/admin | admin.js | GET | /students | adminOnly |
| /api/admin | admin.js | GET | /students/:id | adminOnly |
| /api/admin | admin.js | PATCH | /students/:id | adminOnly |
| /api/admin | admin.js | POST | /students/:id/reset-password | adminOnly |
| /api/admin | admin.js | POST | /students/:id/enrol | adminOnly |
| /api/admin | admin.js | GET | /slots | adminOnly |
| /api/admin | admin.js | PUT | /slots/:id | adminOnly |
| /api/admin | admin.js | DELETE | /slots/:id | adminOnly |
| /api/admin | admin.js | GET | /certificates | adminOnly |
| /api/admin | admin.js | PATCH | /certificates/:id | adminOnly |
| /api/admin | admin.js | GET | /payments | adminOnly |
| /api/admin | admin.js | GET | /courses | adminOnly |
| /api/admin | admin.js | PUT | /courses/:id/price | adminOnly |
| /api/admin | admin.js | GET | /export/:type | adminOnly |
| /api/admin | admin.js | GET | /email-health | adminOnly — **added this session** |
| /api/admin | admin.js | POST | /email-test | adminOnly (rate limited, self-only) — **added this session** |
| /api/admin/blog | adminBlog.js | GET/POST/PUT/DELETE/* | (see file) | requirePermission(blog.manage) |
| /api/admin/media | media.js | GET/POST/PATCH/DELETE/* | (see file) | requirePermission(media.manage) |
| /api/admin/staff | staff.js | GET/POST/PATCH/* | (see file) | adminOnly |
| /api/admin/cms | cms-admin.js | GET/PUT /settings, CRUD collections, pages, enquiries, applications, audit | (see file) | authRequired + per-route permission checks |
| /api/site | site.js | POST | /contact | public (rate limited) |
| /api/site | site.js | POST | /password-reset-request | public (rate limited) |
| /api/site | site.js | GET | /announcements | public |
| /api/site | site.js | GET | /reviews/featured | public |
| /api/site | site.js | GET | /reviews/:courseId | public |
| /api/site | site.js | POST | /reviews/:courseId | authRequired |
| /api/site | site.js | GET/PATCH/DELETE | /admin/messages* | adminOnly |
| /api/site | site.js | GET/POST/DELETE | /admin/announcements* | adminOnly |
| /api/site | site.js | GET/DELETE | /admin/reviews* | adminOnly |
| /api/blog | blog.js | GET | /, /tags, /:slug | public |
| /api/cms | cms-public.js | GET | settings/services/partners/testimonials/faqs/team/milestones/achievements/jobs/pages | public |
| /api/cms | cms-forms.js | POST | /enquiries, /jobs/:slug/apply, /careers/talent-pool | public (rate limited) |
| /api | analytics.js | GET | /status | public |
| /api | analytics.js | POST | /feedback | public (rate limited) |
| /api | analytics.js | POST | /client-errors | public (rate limited) |
| /api | analytics.js | GET | /admin/analytics/* | adminOnly |
| /api | analytics.js | POST | /admin/analytics/daily-reports/run | adminOnly |
| /api | analytics.js | GET | /reports/blog-queue | cron secret |
| /api | analytics.js | POST | /reports/daily/run | cron secret |
| /api | analytics.js | POST | /reports/backup/status | cron secret — **added this session** |
| /api | analytics.js | POST | /reports/ssl/status | cron secret — **added this session** |
| /api | analytics.js | GET | /admin/system | adminOnly — **added this session** |
| / | app.js | GET | /healthz | public |
| / | app.js | GET | /api/status | public — **added this session** |

## Frontend route inventory (App Router)

Public: `/`, `/about`, `/services`, `/services/[slug]`, `/blog`, `/blog/[slug]`, `/blog/rss.xml`, `/careers`, `/careers/[slug]`, `/contact`, `/partners`, `/testimonials`, `/faq`, `/privacy`, `/terms`, `/courses`, `/courses/[id]`, `/verify-certificate`, `/app`, `/status`, `/offline`.  
Auth: `/auth/login`, `/auth/register`, `/auth/forgot-password`, `/auth/reset-password`, `/auth/verify-email`.  
Student: `/student/dashboard`, `/student/learn/[courseId]`, `/student/bookings`, `/student/certificates`, `/student/profile`.  
Checkout: `/checkout`.  
Admin: `/admin/dashboard`, `/admin/students`, `/admin/courses`, `/admin/payments`, `/admin/certificates`, `/admin/blog`, `/admin/blog/new`, `/admin/analytics`, `/admin/cms/*` (settings/pages/team/milestones/achievements/services/faqs/partners/testimonials/careers/applications/enquiries/media/staff/activity), plus `/admin/system`, `/admin/checklist`, `/admin/email-health` (**added this session**).

## Findings by checklist item

### 1. Fully functional website & web app
- **Exists:** All main public pages present; Next 16 build passes; sitemap/robots/llms/rss/manifest routes exist; blog/course dynamic pages exist.
- **Risks/missing:** No automated smoke test script; no Playwright e2e; no link-crawl report; no evidence of production crawl in repo. Some pages depend on backend API at runtime.
- **Severity:** P1 (no automated smoke/e2e proof). P2 (minor UX/content QA).
- **Fix:** Added `scripts/smoke-test.mjs`. Playwright/Lighthouse not fully executed in this environment (browsers not installed) — documented as manual/CI.

### 2. Admin panel complete access
- **Exists:** Admin routes/pages cover courses/pricing, students, payments, certificates, slots/bookings, blog, CMS, media, staff, analytics, reports, errors, activity. Role matrix enforced in backend (`adminOnly` / `requirePermission`).
- **Missing/risky:** No single admin checklist/status page; no explicit email health UI; no backup/SSL status surface. Some admin actions (payment refund note) not modeled.
- **Severity:** P1.
- **Fix:** Added `/admin/system`, `/admin/checklist`, `/admin/email-health` pages and backend `/api/admin/system`, `/api/admin/email-health`, `/api/admin/email-test`.

### 3/4. Auth, password reset, email/OTP verification
- **Exists:** bcrypt passwords; JWT 7d; authRequired checks; rate limits on login/register/otp/reset/verify; email verification token hashed, 24h, single-use; reset token hashed, 1h, single-use; OTP 4-digit hashed (HMAC with JWT secret), 5 min, 5 attempts, 30s cooldown, per-email window limit. Generic forgot-password response.
- **Risks:** JWT stored in localStorage (XSS risk) — mitigated partially by CSP report-only, no dangerouslySetInnerHTML patterns observed in quick scan, but remains a risk; no refresh tokens; reset token not invalidated on password change; no reset confirmation email; register response reveals existing account (enumeration) — kept for UX but noted; no server-side account lockout beyond rate limits.
- **Severity:** P1 (reset invalidation/confirmation), P2 (token storage/enumeration).
- **Fix:** Invalidated reset tokens on password change/admin reset/reset success; added password-change confirmation email after reset; added tests for expired/reused/tampered reset tokens and reset invalidation. Did NOT change OTP rules.

### 5. Database backup & recovery
- **Exists:** MongoDB/JSON dual store; data persisted in Mongo.
- **Missing:** No backup script, no restore script, no backup workflow, no backup status, no recovery drill evidence, no docs.
- **Severity:** P0 (no real backup system on Atlas M0).
- **Fix:** Added `scripts/backup-db.mjs`, `scripts/restore-db.mjs`, `scripts/backup-restore.test.mjs`, `.github/workflows/db-backup.yml`, backup status endpoints, admin status display, `docs/BACKUP_AND_RECOVERY.md`.

### 6. Server configuration & monitoring
- **Exists:** healthz, basic security headers, CORS allowlist, rate limits, JSON body limit, error handler.
- **Missing:** no request-id, no structured request logs, no /api/status, no trust-proxy guidance defaulted for Render, no helmet, no startup env validation summary, no system endpoint, no Sentry. Error log had no requestId.
- **Severity:** P1.
- **Fix:** Added request-id, structured logs, `/api/status`, trust proxy support retained/documented, security headers, request/response correlation, admin system endpoint, docs.

### 7. SSL (HTTPS)
- **Exists:** Vercel/Render provide TLS on default domains.
- **Missing:** no SSL expiry check script/workflow/status; no documented custom-domain verification; HSTS not explicitly set by backend.
- **Severity:** P1.
- **Fix:** Added `scripts/check-ssl.mjs`, `.github/workflows/ssl-check.yml`, HSTS in backend production, SSL status endpoint/storage, admin display, docs.

### 8. API testing & integration verification
- **Exists:** backend node:test suite (auth, courses, payments demo, assessment, cert verify, bookings, admin, blog, OTP).
- **Missing:** endpoint inventory coverage table not generated; no integration verification script; no OpenAPI; no production verification workflow; some endpoints (webhook, system, email health, backup status) untested.
- **Severity:** P1.
- **Fix:** Added `scripts/verify-integrations.mjs`, OpenAPI starter (`docs/api/openapi.yaml`), production verification workflow, added security/system/webhook tests. Full every-endpoint coverage is not complete (see report).

### 9. Responsiveness
- **Exists:** Tailwind responsive UI, mobile nav.
- **Missing:** no automated viewport overflow test/screenshots.
- **Severity:** P1 (no evidence).
- **Fix:** Not fully automated here (Playwright browsers not installed). Documented manual/CI steps; no CSS regressions intentionally introduced.

### 10. Error handling & debugging
- **Exists:** app/global error pages, not-found, backend JSON errors, async wrapping in some routes.
- **Missing:** error reference/request id not shown; no consistent requestId in logs/errors; global error page basic.
- **Severity:** P1.
- **Fix:** Added requestId propagation, error reference display, backend requestId in error logs/responses, docs/debugging guide.

### 11. Payments (Razorpay test mode)
- **Exists:** server-side order creation using DB price, signature verification, demo mode, idempotent verify returns existing paid, admin payments list.
- **Missing:** no webhook endpoint; no raw-body signature handling for webhook; no webhook tests; no manual payment test plan.
- **Severity:** P0 (browser-close-after-pay can miss enrollment without webhook).
- **Fix:** Added `/api/payments/webhook` with HMAC signature verification, idempotent handling for payment.captured/payment.failed/order.paid, raw body capture, tests, payment test plan.

### 12. Performance
- **Exists:** Next image/local patterns, cacheComponents, basic indexes in mongo models (not fully audited).
- **Missing:** no Lighthouse evidence, no bundle analysis run, no API latency measurements.
- **Severity:** P1 (no evidence).
- **Fix:** Added Lighthouse workflow and docs; actual Lighthouse/load numbers not captured in this environment — reported honestly.

## P0/P1 actions taken this session
- P0: Added encrypted backup/restore scripts + workflow + status endpoint + tests/docs.
- P0: Added Razorpay webhook (signature verified, idempotent) + tests.
- P1: Added request IDs, /api/status, security headers, admin system/checklist/email-health, SSL check script/workflow, smoke/verify scripts, reset-token invalidation + confirmation email, mobile TS fix.
- P2: Docs and report templates.

## Known limitations (honest)
- Playwright browsers and Lighthouse Chrome not executed here; CI workflows/scripts provided.
- Full "every endpoint" automated tests not completed; existing suite + added tests pass.
- Render free sleeps; Atlas M0 has no PITR; Vercel Hobby has commercial limits.
