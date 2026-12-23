# Server Configuration

## Backend (Render)
- Service type: Node web service
- Root: `backend`
- Build: `npm install`
- Start: `npm start` (runs `node server.js`)
- Health check: `/healthz` (also `/api/status`)
- Do NOT set `PORT` on Render (Render provides it).
- Set `TRUST_PROXY=1` so rate limits see real client IP.

### Environment variables (Render)
Required: `MONGODB_URI`, `JWT_SECRET`, `CERT_SECRET`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `CORS_ORIGIN`, `APP_URL`, `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RESEND_API_KEY` (or Brevo), `MAIL_FROM_EMAIL`, `MAIL_FROM_NAME`.
Recommended: `NODE_ENV=production`, `TRUST_PROXY=1`, `FRONTEND_URL`, `REVALIDATE_SECRET`, `REPORT_CRON_SECRET`, `RAZORPAY_WEBHOOK_SECRET`.
Optional: `BREVO_API_KEY`, `CONTACT_EMAIL`, `NOTIFY_EMAIL`, `GA4_PROPERTY_ID`, `GA4_SERVICE_ACCOUNT_JSON`, `CLOUDINARY_*`, `REPORT_RECIPIENTS`.

### Runtime hardening (code)
- Request ID (`x-request-id`) generated/echoed; included in error JSON and error log.
- Structured JSON request logs (method/path/status/ms/ip/requestId). No bodies/secrets.
- Security headers: X-Content-Type-Options, X-Frame-Options=DENY, Referrer-Policy, Permissions-Policy, COOP/CORP, HSTS in production.
- JSON body limit 100kb; 413 handled.
- CORS allow-list from `CORS_ORIGIN` (comma-separated). Preflight handled.
- Rate limits on login/register/reset/verify/OTP/contact/careers/feedback.
- Graceful shutdown on SIGTERM/SIGINT (closes HTTP server then flushes DB).

## Frontend (Vercel)
- Project root: `frontend`
- Build: `npm run build`
- Framework: Next.js 16 (App Router, cacheComponents enabled)

### Vercel env vars
Required: `NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_SITE_URL`.
Recommended: `REVALIDATE_SECRET` (same as backend), `NEXT_PUBLIC_GA_MEASUREMENT_ID` (optional).
Optional: contact/org/search verification/store URLs as in `.env.example`.

### Security headers (next.config.ts)
- X-Content-Type-Options: nosniff
- Referrer-Policy: strict-origin-when-cross-origin
- X-Frame-Options: DENY
- Permissions-Policy: camera=(), microphone=(), geolocation=()
- Cross-Origin-Opener-Policy: same-origin-allow-popups (needed for payment popups)
- Content-Security-Policy-Report-Only (does not block; review then enforce)

CSP (report-only) allows: self; inline styles; scripts from self + Google Analytics/Tag Manager + Razorpay checkout; connect/frame to self/https (includes API, Razorpay, GA); images https/data/blob; media https/blob. Tighten after reviewing reports.

## Free-plan / scaling notes
- Render free web services sleep when idle. First request after sleep can take 30-60s+. Mitigation: UptimeRobot/Better Stack ping `https://ev-academy-backend.onrender.com/healthz` every 5 minutes.
- Render disk is ephemeral; do not store uploads/backups locally. Media uses Cloudinary or URLs.
- No in-process cron jobs for production-critical work. Use GitHub Actions calling protected endpoints with `x-cron-secret`.
- Atlas M0: shared, limited, no PITR backups. Use backup scripts/workflow and upgrade before real payments.
- Vercel Hobby: non-commercial limits; upgrade for commercial use.
- When moving to paid plans: enable Render persistent/always-on, Atlas PITR/backups, stricter log retention/alerts, enforce CSP (non-report-only) after validation.

## Render/Vercel settings to confirm
- Render: Health Check Path `/healthz`, Auto-Deploy from main, env vars set, no PORT override.
- Vercel: Production domain matches `NEXT_PUBLIC_SITE_URL`/`APP_URL`/`CORS_ORIGIN`, env vars set for Production, revalidation secret matches backend.
