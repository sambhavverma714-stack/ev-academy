# EV Academy mobile app (Expo + React Native + TypeScript)

Onboarding flow: Welcome, sign up / login sheet, email, 4-digit code, then signed-in tabs
(Programmes, Verify certificate, Profile). It uses the **same Express backend** as the website.
Nothing from `/frontend` is reused.

## Run it (VS Code terminal)

1. Start the backend (terminal 1):

       cd backend
       npm install
       npm run dev

2. Set the API address (terminal 2). Open `mobile/.env` and set `EXPO_PUBLIC_API_URL`:
   - Real phone with Expo Go: `http://<your computer's Wi-Fi IP>:5050` (phone and computer on the same Wi-Fi)
   - Android emulator: `http://10.0.2.2:5050`
   - iOS simulator: `http://localhost:5050`

   Find your IP: Windows `ipconfig` (IPv4 Address), macOS `ipconfig getifaddr en0`, Linux `hostname -I`.

3. Install and start the app:

       cd mobile
       npm install
       npx expo install react react-native react-native-reanimated react-native-worklets react-native-screens react-native-safe-area-context expo-secure-store expo-status-bar expo-linking @expo/vector-icons
       npx expo install typescript @types/react --dev
       npx expo start -c

4. Scan the QR code with Expo Go (Android: the Expo Go app; iPhone: the Camera app).

`npx expo install` picks the library versions that match your Expo SDK, so do not skip step 3.

## If Expo Go says the project is incompatible

Expo Go supports one SDK at a time. The error names the SDK your Expo Go expects (say `57`). Then run:

    npx expo install expo@^57.0.0 --fix

(use that number), and start again with `npx expo start -c`.

## Getting the code during local testing

Without a mail key in `backend/.env`, the backend **prints the 4-digit code in its terminal**.
With `RESEND_API_KEY` and `MAIL_FROM_EMAIL` set, the code is emailed.

## Backend endpoints used

- `POST /api/auth/send-otp` `{ email }`
- `POST /api/auth/verify-otp` `{ email, code }` returns `{ token, user, isNewUser }`
- `GET /api/auth/me` (checks the saved token on launch)
- `GET /api/courses` (real course and module counts on the Welcome cards)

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

- `DEEP_LINKS.md`: the links that open each screen, how to test them, and the domain verification you must do.
- `ASO.md`: store listing copy, keywords, category and the screenshot plan.
