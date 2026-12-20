# Analytics & Monitoring (EV Academy)

This guide explains how to turn on traffic analytics, reports, monitoring, and feedback. All integrations are optional: the app works without them.

## What is already in code

- Cookie consent banner (Accept / Reject / Cookie settings). Analytics loads only after Accept.
- GA4 page tracking (when `NEXT_PUBLIC_GA_MEASUREMENT_ID` is set).
- Key events (no personal data): sign up, login, generate lead, begin checkout, purchase, certificate verify, blog read (60%), feedback submitted.
- First-touch attribution stored on the user record (UTM/referrer/landing page/channel). Stored only after consent.
- Admin analytics page: `/admin/analytics` (real DB data + GA4 panel when connected).
- Daily report stored in DB (`dailyReports`) and GitHub Actions cron workflow.
- Error logging (backend + frontend) with basic PII scrubbing.
- Public status endpoint: `GET /api/status` and frontend page `/status`.
- Feedback collection (`POST /api/feedback`) and admin review/export in `/admin/analytics`.
- Search verification meta tags supported by env vars; sitemap/robots/canonical already present.

## 1) GA4 (traffic)

1. In Google Analytics, create a GA4 property and a Web data stream for `https://evacademy.in`.
2. Copy the Measurement ID (`G-...`).
3. In Vercel (frontend project) add env var:
   - `NEXT_PUBLIC_GA_MEASUREMENT_ID=G-XXXX`
4. Redeploy frontend.
5. Verify: open site, accept cookies, visit a few pages, then check GA4 Realtime.

## 2) Admin GA4 traffic panel (optional)

The admin page can show GA4 totals/top pages/sources using the GA4 Data API.

1. In Google Cloud, enable **Google Analytics Data API**.
2. Create a service account and download JSON key.
3. In GA4 Property access management, add the service account email as **Viewer**.
4. In Render (backend) set:
   - `GA4_PROPERTY_ID=123456789` (numeric property ID)
   - `GA4_SERVICE_ACCOUNT_JSON=<full JSON or base64 JSON>`
5. Redeploy backend. Open `/admin/analytics` and confirm the GA4 card shows data.

If not configured, the admin page shows “Connect GA4” instructions (no fake data).

## 3) Google Search Console

1. Open Google Search Console and add property `https://evacademy.in` (or domain property).
2. Verify ownership:
   - DNS TXT (recommended), or
   - HTML meta tag: set Vercel env `NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION=...` and redeploy.
3. Submit sitemap: `https://evacademy.in/sitemap.xml`.
4. Check Pages/Indexing and Core Web Vitals after a few days.

## 4) Bing Webmaster Tools

1. Add site in Bing Webmaster Tools.
2. Verify with meta tag: set Vercel env `NEXT_PUBLIC_BING_SITE_VERIFICATION=...` and redeploy.
3. Submit sitemap: `https://evacademy.in/sitemap.xml`.

## 5) Uptime monitoring

Use UptimeRobot (free) or Better Stack:

1. Monitor `https://ev-academy-backend.onrender.com/healthz` (keyword/200 check), every 5 minutes.
2. Monitor `https://evacademy.in` (or Vercel URL) every 5 minutes.
3. Optional: monitor `https://ev-academy-backend.onrender.com/api/status` for `"status":"ok"`.
4. Add email alert contacts.

## 6) Daily report (GitHub Actions)

The workflow `.github/workflows/daily-report.yml` runs at 02:30 UTC daily (and can be run manually).

Set GitHub repo secrets:
- `BACKEND_URL` = `https://ev-academy-backend.onrender.com`
- `REPORT_CRON_SECRET` = a long random secret

Set Render backend env:
- `REPORT_CRON_SECRET` = same secret
- `REPORT_RECIPIENTS` = optional comma-separated emails (requires mailer envs already configured)

Verify:
1. Run the workflow manually in GitHub Actions.
2. Confirm a row appears in Admin > Analytics > Daily / weekly reports.
3. If recipients are configured, confirm email received.

## 7) Error monitoring

- Backend logs server errors to `errorLogs` (PII scrubbed) and shows them in Admin > Analytics.
- Frontend error boundaries report client errors to `POST /api/client-errors` (rate-limited, scrubbed).
- Optional Sentry: not wired by default to avoid extra dependency/PII risk. If added later, use env-gated setup and scrub PII.

## 8) Feedback

- Users can submit a small feedback prompt after checkout/certificate (once per browser unless dismissed/submitted).
- Admin can review feedback in `/admin/analytics` (status: new/reviewed/archived).

## Privacy / compliance notes

- Analytics is consent-gated (default denied).
- No PII is sent to GA4.
- Attribution is stored in first-party DB only after consent.
- Privacy Policy was updated in code; have a legal professional review before treating as legal advice.
