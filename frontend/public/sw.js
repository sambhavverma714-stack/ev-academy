// EV Academy service worker. Deliberately small and safe:
//  - it only shows an offline page when a page cannot be loaded because there is no connection;
//  - it never stores API, login, student, admin or payment responses;
//  - it does not touch POST requests or requests to other websites (for example payments).
const VERSION = "v1";
const CACHE = `ev-academy-offline-${VERSION}`;
const OFFLINE_URL = "/offline";
const ICONS = ["/icon-192.png", "/icon-512.png"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE);
      // Save the offline page together with the scripts and styles it needs to display
      const res = await fetch(OFFLINE_URL, { cache: "reload" });
      const html = await res.clone().text();
      const assets = [...html.matchAll(/(?:href|src)="(\/_next\/static\/[^"]+)"/g)].map((m) => m[1]);
      await cache.put(OFFLINE_URL, res);
      await Promise.all(
        [...new Set([...assets, ...ICONS])].map((url) => cache.add(url).catch(() => undefined))
      );
      await self.skipWaiting();
    })()
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(keys.filter((k) => k.startsWith("ev-academy-offline-") && k !== CACHE).map((k) => caches.delete(k)));
      await self.clients.claim();
    })()
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // A page that fails to load because the device is offline -> show the offline page
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request).catch(async () => (await caches.match(OFFLINE_URL)) || Response.error())
    );
    return;
  }

  // The offline page's own scripts and styles: use the saved copy only when the network fails
  if (url.pathname.startsWith("/_next/static/")) {
    event.respondWith(fetch(request).catch(async () => (await caches.match(request)) || Response.error()));
  }
});
