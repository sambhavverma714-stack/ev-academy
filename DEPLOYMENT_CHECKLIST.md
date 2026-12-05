# Deployment checklist

Environment variables for the backend, frontend and mobile app. Do not commit secrets. Set them in
the hosting platform / build environment. "Required" means the feature or deployment will not work
correctly without it.

## Backend (`backend/`)

| Variable | Required | Purpose |
|---|---|---|
| `PORT` | No (default `5050`) | Port the Express API listens on. |
| `MONGODB_URI` | Yes for production | MongoDB connection string. Without it, development data is stored in `backend/data/db.json`; do not use the JSON file in production. |
| `JWT_SECRET` | Recommended | Secret used to sign login JWTs. If unset, the app generates/uses a dev secret; set a strong value in production. |
| `CERT_SECRET` | Recommended | Secret used to sign certificates. If unset, the app generates/uses a dev secret; set a strong value in production. |
| `ADMIN_EMAIL` | No | Initial admin account email, used only the first time the app starts. |
| `ADMIN_PASSWORD` | No | Initial admin account password, used only the first time the app starts. |
| `CORS_ORIGIN` | Yes for deployed frontend | Comma-separated list of exact browser origins allowed to call the API, with no trailing slash. Set to the deployed frontend origin, for example `https://www.your-domain.com`. If you serve both www and non-www, include both: `https://your-domain.com,https://www.your-domain.com`. |
| `TRUST_PROXY` | Yes when behind a proxy | Reverse-proxy trust setting. Default is off. Set to `1` when the API runs behind a trusted reverse proxy/load balancer so rate limiting and `req.ip` use the real client IP. Only enable this when the app is not directly reachable from the internet. |
| `APP_URL` | Recommended | Website address used inside verification and password-reset emails, for example `https://www.your-domain.com`. |
| `MAIL_FROM_EMAIL` | Yes for email delivery | Sender email address verified with your email provider. |
| `MAIL_FROM_NAME` | No | Sender display name for emails. |
| `BREVO_API_KEY` | One email provider required for email delivery | Brevo API key. Choose either Brevo or Resend. |
| `RESEND_API_KEY` | One email provider required for email delivery | Resend API key. Choose either Brevo or Resend. Without an email provider, OTP and verification emails are printed in the backend terminal. |
| `CONTACT_EMAIL` | No | Address that receives messages from the Contact page. |
| `RAZORPAY_KEY_ID` | Yes for live payments | Razorpay key ID. Without Razorpay keys, the school runs in demo mode and no money is taken. |
| `RAZORPAY_KEY_SECRET` | Yes for live payments | Razorpay key secret. |
| `OTP_SEND_LIMIT` | No (default `10`) | Per-IP OTP send limit per 15 minutes. |
| `OTP_VERIFY_LIMIT` | No (default `30`) | Per-IP OTP verify limit per 15 minutes. |
| `REGISTER_LIMIT` | No (default `10`) | Per-IP registration limit per 15 minutes. |

## Frontend (`frontend/`)

| Variable | Required | Purpose |
|---|---|---|
| `NEXT_PUBLIC_SITE_URL` | Yes for production | Public website address, no trailing slash (for example `https://www.your-domain.com`). Used for canonical URLs, sitemap, robots, llms.txt and structured data. |
| `NEXT_PUBLIC_API_URL` | Yes | Browser-visible Express API address. |
| `API_URL` | No | Optional server-side API address if it differs from the browser address (for example a private network URL on the hosting platform). Takes precedence over `NEXT_PUBLIC_API_URL` on the server. |
| `NEXT_PUBLIC_PLAY_STORE_URL` | No | Google Play listing URL. When unset, store links/placeholders in the app page may be hidden or use existing placeholder behavior. |
| `NEXT_PUBLIC_APP_STORE_URL` | No | App Store listing URL. When unset, store links/placeholders in the app page may be hidden or use existing placeholder behavior. |
| `NEXT_PUBLIC_CONTACT_EMAIL` | No | Contact email shown on the Contact page. If set, also adds `contactPoint.email` to EducationalOrganization JSON-LD. |
| `NEXT_PUBLIC_CONTACT_PHONE` | No | Contact phone shown on the Contact page. If set and contact email is set, also adds `contactPoint.telephone` to EducationalOrganization JSON-LD. |
| `NEXT_PUBLIC_CONTACT_ADDRESS` | No | Contact address shown on the Contact page. Can contain `\n` for line breaks. |
| `ANDROID_PACKAGE_NAME` | Required for Android https app links | Android app package name served by `/.well-known/assetlinks.json`. If unset, that route returns 404. |
| `ANDROID_SHA256_FINGERPRINTS` | Required for Android https app links | Comma-separated SHA-256 certificate fingerprints served by `/.well-known/assetlinks.json`. If unset, that route returns 404. |
| `APPLE_TEAM_ID` | Required for iOS universal links | Apple Team ID served by `/.well-known/apple-app-site-association`. If unset, that route returns 404. |
| `APPLE_BUNDLE_ID` | Required for iOS universal links | iOS bundle ID served by `/.well-known/apple-app-site-association`. If unset, that route returns 404. |

## Mobile (`mobile/`)

| Variable | Required | Purpose |
|---|---|---|
| `EXPO_PUBLIC_API_URL` | Yes | Backend API address. Real devices cannot use `localhost`; use your computer IP for Expo Go or the deployed API URL for builds. |
| `EXPO_PUBLIC_SITE_URL` | No, but needed for website/deep-link features | Website address, no trailing slash (for example `https://www.your-domain.com`). Used for "Enrol on the website" checkout links and for registering https app links in `app.config.js`. Hide/absence means those website-link features are not shown. |

## Deployment checks

- Set `TRUST_PROXY=1` only behind a trusted reverse proxy. Leaving it off when directly exposed is safer; turning it on when not behind a trusted proxy allows clients to spoof IPs.
- Set `CORS_ORIGIN` to the exact frontend origin(s), no trailing slash. Do not use `*` for credentialed browser requests.
- Run `cd frontend && npm run build` before deploying the frontend.
- Run `cd backend && npm test` before deploying backend changes.
- Confirm `/.well-known/assetlinks.json` and `/.well-known/apple-app-site-association` return 200 with JSON only after the required env vars are set; they return 404 when unset.
