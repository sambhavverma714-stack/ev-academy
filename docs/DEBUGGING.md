# Debugging Guide

## Where to look
- **Render logs:** Render dashboard > service > Logs. Look for JSON lines with `id` (requestId), `status`, `path`, `message`.
- **Vercel logs:** Vercel project > Logs/Observability. Filter by path or error.
- **Admin Error Log:** `/admin/analytics` (Errors tab) shows deduped backend/client errors (message/route/status/count/last seen/requestId).
- **Admin System:** `/admin/system` shows DB, backup, SSL, integration config booleans, error counts.

## Find an error by reference
1. User reports "Reference: <id>" (shown on error page).
2. Search Render logs for that id (`"id":"<id>"`).
3. Also check Admin > Analytics > Errors for matching requestId/fingerprint.
4. The backend response also returns `requestId` in JSON for API errors.

## Common problems
| Symptom | Likely cause | Fix |
|---|---|---|
| Frontend can't call API / CORS error | `CORS_ORIGIN` missing or wrong | Set Render `CORS_ORIGIN` to exact site origin(s), no trailing slash |
| Password reset/verify links point to wrong host | `APP_URL` wrong | Set Render `APP_URL` to the frontend URL |
| Backend slow on first request | Render free plan sleeping | Wait 30-60s; set UptimeRobot ping to `/healthz` every 5 min |
| "Server error" / 500 | Missing env var, DB issue, code bug | Check Render logs by requestId; confirm env vars and MongoDB connectivity |
| Email not received | Resend/Brevo not configured or domain not verified | Set `RESEND_API_KEY`+`MAIL_FROM_EMAIL`; verify domain in Resend; use Admin Email health test |
| Razorpay checkout fails | Keys missing/wrong mode | Confirm `RAZORPAY_KEY_ID/SECRET` on Render; test keys start with `rzp_test_` |
| Webhook not enrolling after payment | Webhook secret/URL/events wrong | Configure Razorpay webhook URL + secret; check Render logs for `/api/payments/webhook` |
| Stale content after CMS change | Revalidation not configured | Set `FRONTEND_URL` + `REVALIDATE_SECRET` on both Render and Vercel |
| 401 on admin API | Missing/expired token or wrong role | Re-login; confirm user role in Admin > Staff/Students |
| Build fails on Vercel | Env/type error/cacheComponents issue | Check Vercel build logs; run `npm run build` locally with backend running |
