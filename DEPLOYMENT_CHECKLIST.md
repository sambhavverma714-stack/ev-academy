# Deployment checklist (environment variables)

No real secrets in this file. Set values in your host dashboards (Render, Vercel, Expo/EAS), not in git.

## Backend (Render / Node API)

Set in the API service environment. **Do not set `PORT` on Render** (the platform provides it).

**Required**
- `MONGODB_URI` — MongoDB connection string (e.g. MongoDB Atlas). Database for users, courses, payments, etc.
- `JWT_SECRET` — Long random string used to sign auth tokens. Keep secret; changing it invalidates existing tokens.
- `CERT_SECRET` — Long random string used to sign/verify certificate IDs. Keep secret.
- `ADMIN_EMAIL` — Email for the initial admin account (used/ensured on startup as appropriate).
- `ADMIN_PASSWORD` — Strong password for the initial admin account.
- `CORS_ORIGIN` — Comma-separated allowed browser origins for the Next.js site (no trailing slash), e.g. `https://your-site.vercel.app`.
- `APP_URL` — **Website (frontend) URL** (e.g. `https://your-site.vercel.app`). Used in verification and password-reset emails/links. Must be the site, not the API.
- `RAZORPAY_KEY_ID` — Razorpay API key ID (live or test). Required for live payment flow when both Razorpay keys are set.
- `RAZORPAY_KEY_SECRET` — Razorpay API key secret. Required together with `RAZORPAY_KEY_ID`.
- `RESEND_API_KEY` — Resend API key for sending email (verification, password reset, OTP emails). Required if you send mail via Resend (and/or use as configured).
- `MAIL_FROM_EMAIL` — Verified sender email address in your email provider (Resend/Brevo as used by the app).
- `MAIL_FROM_NAME` — Display name for outgoing mail (e.g. `EV Academy`).

**Optional / situational**
- `NODE_ENV` — Set to `production` in production.
- `BREVO_API_KEY` — Alternative email provider key if used by the deployment (app may support Brevo/Resend depending on configuration).
- `CONTACT_EMAIL` — Inbox that receives messages from the website Contact form (server-side mail target).
- `TRUST_PROXY` — Set to `1` only when running behind a trusted reverse proxy (e.g. Render) so client IP/rate limits use real IPs.
- `OTP_SEND_LIMIT` — Per-IP OTP send limit per 15 minutes (default in app if unset).
- `OTP_VERIFY_LIMIT` — Per-IP OTP verify limit per 15 minutes (default in app if unset).

## Frontend (Vercel / Next.js)

Set in the Vercel project (Environment Variables). Public vars are exposed to the browser only when prefixed `NEXT_PUBLIC_`.

**Required (typical)**
- `NEXT_PUBLIC_API_URL` — Public base URL of the backend API (e.g. `https://your-api.onrender.com`), no trailing slash.
- `NEXT_PUBLIC_SITE_URL` — Public website URL (e.g. `https://your-site.vercel.app`), no trailing slash. Used for canonicals, sitemap, robots, JSON-LD, OG URLs.

**Optional**
- `API_URL` — Server-side API URL override for Next.js server code if different from `NEXT_PUBLIC_API_URL` (private network URL in some hosts).
- `NEXT_PUBLIC_CONTACT_EMAIL` — Shown on Contact page and used in Organization JSON-LD contact point when set.
- `NEXT_PUBLIC_CONTACT_PHONE` — Shown on Contact page and used in Organization JSON-LD when set.
- `NEXT_PUBLIC_CONTACT_ADDRESS` — Shown on Contact page (line breaks with `\n`) when set.
- `NEXT_PUBLIC_ORG_STREET`, `NEXT_PUBLIC_ORG_CITY`, `NEXT_PUBLIC_ORG_REGION`, `NEXT_PUBLIC_ORG_POSTAL`, `NEXT_PUBLIC_ORG_COUNTRY` — If **all** set, a PostalAddress is added to Organization JSON-LD; if any missing, none added.
- `NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION` — Google Search Console verification token; adds meta verification when set.
- `NEXT_PUBLIC_BING_SITE_VERIFICATION` — Bing (msvalidate.01) verification token; adds meta verification when set.
- `NEXT_PUBLIC_PLAY_STORE_URL` — Play Store listing URL shown in the web app/footer links where used.
- `NEXT_PUBLIC_APP_STORE_URL` — App Store listing URL shown in the web app/footer links where used.

**Deep link verification (optional; routes return 404 if unset)**
- `ANDROID_PACKAGE_NAME` — Android app package (e.g. `com.evacademy.app`).
- `ANDROID_SHA256_FINGERPRINTS` — Comma-separated SHA-256 certificate fingerprints for `assetlinks.json`.
- `APPLE_TEAM_ID` — Apple Developer Team ID for Apple App Site Association.
- `APPLE_BUNDLE_ID` — iOS bundle ID (e.g. `com.evacademy.app`).

## Mobile (Expo / EAS)

Set in `app.json`/`app.config.*` env handling or EAS Secrets/variables as appropriate. Do **not** commit secrets.

**Required / important**
- `EXPO_PUBLIC_API_URL` — Backend API base URL (e.g. `https://your-api.onrender.com`). Must match deployed API and CORS expectations.
- `EXPO_PUBLIC_SITE_URL` — Website URL used for “Enrol on the website” links (e.g. `https://your-site.vercel.app`). If unset, that button/link may be hidden.

**Optional**
- Store listing URLs are typically managed in store consoles; any in-app links should come from env/build config only if you add them later (no secrets).
- Deep link related values for native builds are configured in `app.json` / EAS and must align with the web `.well-known` files when using https app links (see `mobile/DEEP_LINKS.md`).

## Blog
- No new environment variables are required for blog itself.
- Blog posts are stored in the same database (MongoDB/JSON store) as the rest of the app.
- Cover images: uploaded coverImageUrl wins; otherwise a generated branded cover is used (`/blog/[slug]/opengraph-image`). coverImageUrl may be an https URL or an internal path starting with `/`.
- Scheduled posts become public automatically when `publishAt` passes (no cron job needed).

## Analytics / monitoring (optional, code is safe when unset)

**Frontend (Vercel)**
- `NEXT_PUBLIC_GA_MEASUREMENT_ID` — GA4 Measurement ID (e.g. `G-XXXX`). The site loads Google Analytics only after the user accepts analytics cookies. Leave unset to disable GA.

**Backend (Render)**
- `GA4_PROPERTY_ID` — numeric GA4 property ID for the admin traffic panel (Google Analytics Data API).
- `GA4_SERVICE_ACCOUNT_JSON` — Google service account JSON (or base64-encoded JSON) with Viewer access to that GA4 property. Keep secret. Used only server-side.
- `REPORT_CRON_SECRET` — long random secret. GitHub Actions sends it as `x-cron-secret` to `POST /api/reports/daily/run`.
- `REPORT_RECIPIENTS` — optional comma-separated emails to receive daily report summaries (uses existing mailer config).

**GitHub Actions secrets (repo settings)**
- `BACKEND_URL` — `https://ev-academy-backend.onrender.com` (no trailing slash)
- `REPORT_CRON_SECRET` — same value as backend `REPORT_CRON_SECRET`

**Manual/external setup (not code secrets)**
- Google Analytics 4: create property + web stream, copy Measurement ID, add to Vercel. If you want the admin GA panel, enable Google Analytics Data API and create a service account with property Viewer access.
- Google Search Console: verify site (DNS or meta tag using `NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION`), submit `https://evacademy.in/sitemap.xml`.
- Bing Webmaster Tools: verify (meta tag using `NEXT_PUBLIC_BING_SITE_VERIFICATION`), submit sitemap.
- UptimeRobot (or Better Stack): monitor `https://ev-academy-backend.onrender.com/healthz` and `https://evacademy.in` every 5 minutes with email alerts.

## CMS (admin-managed pages/content)

**Backend (Render)**
- `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` — optional but recommended. Enables admin Media Library uploads (images 5MB jpg/png/webp, videos 50MB mp4/webm, PDFs 5MB). If unset, admins can still paste https image URLs.
- `FRONTEND_URL` — deployed Next.js site URL (e.g. `https://ev-academy-1fed.vercel.app`). Used by backend to trigger cache revalidation after CMS changes.
- `REVALIDATE_SECRET` — long random secret shared with frontend. Backend sends it when calling the frontend revalidation route.
- `NOTIFY_EMAIL` — optional inbox for contact enquiry and career application notifications.

**Frontend (Vercel)**
- `REVALIDATE_SECRET` — same value as backend. Secures `POST /api/revalidate`.

**Notes**
- Admin updates appear on the live site automatically when FRONTEND_URL + REVALIDATE_SECRET are configured on both sides. Without them, cached public pages refresh within ~5 minutes (cacheLife fallback).
- Run the CMS seed script once after deploy (see `docs/CMS_GUIDE.md` / final report). Never commit credentials.
- Render disk is temporary: no local file uploads. Media uses Cloudinary or https URLs.


## QA hardening additions (2026-12-23)

**Backend (Render)**
- `RAZORPAY_WEBHOOK_SECRET` — Razorpay webhook secret (Dashboard > Webhooks). Required for the webhook endpoint to accept events. Keep secret.
- `TRUST_PROXY=1` — recommended on Render so rate limits use the real client IP.
- `BACKUP_PASSPHRASE` — NOT required on Render; used by backup/restore scripts and GitHub Actions. Store in GitHub Secrets and a password manager.

**GitHub Actions secrets (repo settings)**
- `MONGODB_URI` — same production MongoDB URI (used by db-backup workflow). Keep secret.
- `BACKUP_PASSPHRASE` — long random passphrase for encrypting backups. Keep secret; losing it makes backups unrecoverable.
- `BACKEND_URL` — `https://ev-academy-backend.onrender.com` (no trailing slash) (already used by reports; also used by backup/SSL status posting).
- `REPORT_CRON_SECRET` — same value as backend (already used by daily report).

**GitHub Actions workflows added**
- `.github/workflows/db-backup.yml` — nightly encrypted backup + artifact upload + status post.
- `.github/workflows/ssl-check.yml` — weekly SSL expiry check.
- `.github/workflows/production-verification.yml` — manual smoke + SSL check.
- `.github/workflows/lighthouse.yml` — weekly Lighthouse report (non-blocking).

**Razorpay webhook (manual)**
- URL: `https://ev-academy-backend.onrender.com/api/payments/webhook`
- Events: `payment.captured`, `payment.failed`, `order.paid`
- Secret: set the same value as `RAZORPAY_WEBHOOK_SECRET` on Render.

**Resend (manual)**
- Verify the sending domain in Resend and set `MAIL_FROM_EMAIL` to an address on that domain before expecting delivery to arbitrary recipients.
- Use Admin > Email health (`/admin/email-health`) to confirm config and send a test email to the signed-in admin.
