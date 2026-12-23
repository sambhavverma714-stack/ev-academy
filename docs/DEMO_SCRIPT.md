# Demo Script (10 minutes)

## 1) Fully functional website (1 min)
- Open https://ev-academy-1fed.vercel.app (home). Click Courses, Blog, Services, Careers, Contact, FAQ.
- Show a course detail and a blog post. Show footer/legal pages.

## 2) Admin panel (1 min)
- Login as admin. Open `/admin/dashboard`.
- Open `/admin/checklist` to show live reachability/counts for every area.
- Open Students, Courses (edit price), Payments, Certificates, Blog, CMS Settings.

## 3/4) Auth, verification, reset (2 min)
- Register a new user (show verification email flow / outbox in local demo).
- Login/logout. Use Forgot password -> reset link -> set new password -> login.
- Show Admin > Email health and send test email (if configured).

## 5) Backup & recovery (1 min)
- Show GitHub Actions "Database backup" workflow and latest artifact.
- Show `/admin/system` backup status.
- In terminal: run `node --test scripts/backup-restore.test.mjs` and show backup/restore commands in `docs/BACKUP_AND_RECOVERY.md`.

## 6/7) Server config & SSL/HTTPS (1 min)
- Show `/admin/system` (version/uptime/db/backup/errors/integrations/SSL).
- Run `node scripts/check-ssl.mjs` to show cert issuer/expiry/days left.

## 8) API testing & integrations (1 min)
- Run `cd backend && npm test` (all tests pass).
- Show `scripts/verify-integrations.mjs` output and `docs/api/openapi.yaml`.

## 9) Responsiveness (1 min)
- Open DevTools responsive mode (360/768/1440) on home, course, blog, login, admin.

## 10) Error handling/debugging (30 sec)
- Open a non-existent page (404). Show error reference on a forced error (dev) and Admin > Analytics errors.

## 11) Payments (1 min)
- Show checkout flow in Razorpay test mode (or demo mode locally). Show webhook endpoint/config in docs and Admin > Payments.

## 12) Performance (30 sec)
- Show Lighthouse workflow/report artifact and `docs/performance/` summary (when captured).
