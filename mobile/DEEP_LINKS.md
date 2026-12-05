# Deep links

Website links can open the right screen in the app.

| Link | Opens |
|---|---|
| `evacademy://welcome` | Welcome |
| `evacademy://login` | Login (email) |
| `evacademy://login/signup` | Sign up (email) |
| `evacademy://home` | Home / Programmes tab (only if signed in; otherwise the app shows Welcome) |
| `evacademy://programmes` | Programmes tab (only if signed in; otherwise the app shows Welcome) |
| `evacademy://verify` | Verify certificate tab (only if signed in; otherwise the app shows Welcome) |
| `https://<your-domain>/app/welcome`, `/app/login`, `/app/login/signup`, `/app/home`, `/app/programmes`, `/app/verify` | The same screens, from a normal web link |

The email code screen is not a deep link: it needs an email address that is only known during sign-in.

## Try it during development (Expo Go)

Expo Go does not use the `evacademy://` scheme. Use the Expo Go address instead, with your computer's IP:

    exp://192.168.1.25:8081/--/login
    exp://192.168.1.25:8081/--/programmes
    exp://192.168.1.25:8081/--/verify

Open one from the phone's browser or Notes app and tap it. Or from the terminal, with the app running:

    npx uri-scheme open "exp://192.168.1.25:8081/--/programmes" --ios
    npx uri-scheme open "exp://192.168.1.25:8081/--/programmes" --android

## Try it in a real build (development or release build)

    npx uri-scheme open "evacademy://programmes" --ios
    npx uri-scheme open "evacademy://verify" --android

## Turning on https links (do this when you have a real domain and published apps)

1. Put your website address in `mobile/.env`: `EXPO_PUBLIC_SITE_URL=https://www.your-domain.com`
   and rebuild the app. `app.config.js` then registers the domain automatically.
2. **Android:** host `https://www.your-domain.com/.well-known/assetlinks.json` with your app's
   package name and the SHA-256 certificate fingerprint from Play Console, then check it under Play
   Console, App integrity. The Next.js frontend can serve this file when you set
   `ANDROID_PACKAGE_NAME` and `ANDROID_SHA256_FINGERPRINTS` (comma separated) in the frontend
   environment (see `frontend/.env.example`).
3. **iOS:** host `https://www.your-domain.com/.well-known/apple-app-site-association` (no file
   extension, served as `application/json`) with your Apple Team ID and bundle ID, for the path
   `/app/*`. The Next.js frontend can serve this file when you set `APPLE_TEAM_ID` and
   `APPLE_BUNDLE_ID` in the frontend environment (see `frontend/.env.example`).
4. These files need values only you have (certificate fingerprint, Team ID). Universal links and app
   links never work in Expo Go.
