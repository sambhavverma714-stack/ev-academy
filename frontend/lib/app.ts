// Mobile app links. The store URLs below are PLACEHOLDERS until the app is published:
// set NEXT_PUBLIC_PLAY_STORE_URL and NEXT_PUBLIC_APP_STORE_URL to the real listings.
export const PLAY_STORE_URL =
  process.env.NEXT_PUBLIC_PLAY_STORE_URL || "https://play.google.com/store/apps/details?id=com.evacademy.app";
export const APP_STORE_URL =
  process.env.NEXT_PUBLIC_APP_STORE_URL || "https://apps.apple.com/app/ev-academy/id0000000000";

// Custom link scheme registered by the mobile app (mobile/app.json)
export const APP_LOGIN_LINK = "evacademy://login";
