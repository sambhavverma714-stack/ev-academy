"use client";

import { useEffect } from "react";

// Registers the service worker on the live site only (not in `npm run dev`, to avoid confusion).
export function RegisterServiceWorker() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker
      .register("/sw.js", { scope: "/", updateViaCache: "none" })
      .catch(() => {
        // The site works the same without it
      });
  }, []);
  return null;
}
