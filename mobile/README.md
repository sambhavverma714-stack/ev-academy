# EV Academy mobile app (Expo + React Native + TypeScript)

Onboarding flow: Welcome, sign up / login sheet, email, 4-digit code, then signed-in tabs
(**Programmes**, **Verify certificate**, **Profile**). It uses the **same Express backend** as the website. Nothing from `/frontend` is reused.

## Run it (VS Code terminal)

1. Start the backend (terminal 1):

       cd backend
       npm install
       npm run dev

2. Set the API address (terminal 2). Create/edit `mobile/.env` and set `EXPO_PUBLIC_API_URL`:
   - Real phone with Expo Go: `http://<your computer's Wi-Fi IP>:5050` (phone and computer on the same Wi-Fi)
   - Android emulator: `http://10.0.2.2:5050`
   - iOS simulator: `http://localhost:5050`

   Find your IP: Windows `ipconfig` (IPv4 Address), macOS `ipconfig getifaddr en0`, Linux `hostname -I`.

3. Install and start the app:

       cd mobile
       npm install
       npx expo start -c

4. Scan the QR code with Expo Go (Android: the Expo Go app; iPhone: the Camera app).

If Expo Go says the project is incompatible, run `npx expo install expo@<sdk> --fix` for the SDK it expects, then `npx expo start -c`.

## Point the app at the live API (production)

Set in `mobile/.env` (or your EAS environment) before building:

    EXPO_PUBLIC_API_URL=https://ev-academy-backend.onrender.com

For “Enrol on the website” links in the app, also set:

    EXPO_PUBLIC_SITE_URL=https://<your-vercel-site>

If `EXPO_PUBLIC_SITE_URL` is unset, the enrol button is hidden.

## Getting the code during local testing

Without a mail key in `backend/.env`, the backend prints the 4-digit code in its terminal. With `RESEND_API_KEY` and `MAIL_FROM_EMAIL` set, the code is emailed.

## Backend endpoints used (current)

- `POST /api/auth/send-otp` `{ email }`
- `POST /api/auth/verify-otp` `{ email, code }` returns `{ token, user, isNewUser }`
- `GET /api/auth/me` (checks the saved token on launch; on 401 the app signs out)
- `GET /api/courses` (Programmes list)
- `GET /api/courses/:id/preview` (Programme detail: module titles)
- `GET /api/certificates/verify/:id` (Verify certificate tab; public endpoint used by the app)

## EAS builds (exact commands)

From `mobile/` (install EAS CLI if needed: `npm i -g eas-cli`, then `eas login`):

    cd mobile
    eas build --profile development --platform android
    eas build --profile development --platform ios
    eas build --profile preview --platform android
    eas build --profile preview --platform ios
    eas build --profile production --platform android
    eas build --profile production --platform ios

Build profiles are defined in `mobile/eas.json` (`development`, `preview`, `production`). No secrets are stored there; set API URLs and other public env via EAS project env or local `.env` as appropriate for your workflow.

## Project layout

    App.tsx, index.ts
    src/theme.ts            colours and radii
    src/api.ts, config.ts   API client and base URL
    src/auth/               token in expo-secure-store, sign in / out
    src/navigation/         auth stack, signed-in tabs and programmes stack
    src/components/         Button, EvLogo, FloatingCard, OtpInput
    src/screens/            Welcome, AuthSheet, Login, Verify (OTP),
                            Programmes, ProgrammeDetail, VerifyCertificate, Profile

## Deep links and store listing

- `DEEP_LINKS.md`: links (`evacademy://...`, and optional https app links), testing, and domain verification.
- `ASO.md`: store listing copy, keywords, category and screenshot plan (reflects current app behaviour).
