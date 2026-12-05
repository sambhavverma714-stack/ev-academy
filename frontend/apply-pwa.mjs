// Run from the frontend folder:  node apply-pwa.mjs
// Makes the three small edits that connect the PWA files to your existing code.
// Safe to run twice: it skips edits that are already there and stops with a message
// if it cannot find the line it needs.
import fs from "node:fs";

let problems = 0;
function edit(file, steps) {
  if (!fs.existsSync(file)) { console.log(`MISSING  ${file}`); problems++; return; }
  let s = fs.readFileSync(file, "utf8");
  for (const { done, find, replace, label } of steps) {
    if (s.includes(done)) { console.log(`skip     ${file}: ${label} (already done)`); continue; }
    if (!s.includes(find)) { console.log(`NOT FOUND ${file}: ${label}`); problems++; continue; }
    s = s.replace(find, replace);
    console.log(`ok       ${file}: ${label}`);
  }
  fs.writeFileSync(file, s);
}

edit("app/layout.tsx", [
  { label: "Viewport import", done: "Viewport }", find: 'import type { Metadata } from "next";', replace: 'import type { Metadata, Viewport } from "next";' },
  { label: "register import", done: "RegisterServiceWorker } from", find: 'import { AuthProvider } from "@/contexts/AuthContext";', replace: 'import { AuthProvider } from "@/contexts/AuthContext";\nimport { RegisterServiceWorker } from "@/components/pwa/register-sw";' },
  { label: "Apple tags", done: "appleWebApp", find: "  applicationName: SITE_NAME,\n", replace: '  applicationName: SITE_NAME,\n  appleWebApp: { capable: true, title: SITE_NAME, statusBarStyle: "black-translucent" },\n  icons: { apple: "/apple-touch-icon.png" },\n' },
  { label: "theme colour", done: "export const viewport", find: "export default function RootLayout", replace: 'export const viewport: Viewport = {\n  themeColor: "#05070a",\n};\n\nexport default function RootLayout' },
  { label: "register component", done: "<RegisterServiceWorker />", find: "          <Footer />\n        </AuthProvider>", replace: "          <Footer />\n          <RegisterServiceWorker />\n        </AuthProvider>" },
]);

edit("next.config.ts", [
  { label: "service worker headers", done: "/sw.js", find: "  turbopack: {", replace: `  async headers() {
    return [
      {
        // The service worker must never be cached, so updates reach people straight away
        source: "/sw.js",
        headers: [
          { key: "Content-Type", value: "application/javascript; charset=utf-8" },
          { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
        ],
      },
    ];
  },
  turbopack: {` },
]);

edit("components/sections/get-the-app.tsx", [
  { label: "install import", done: "InstallWebApp } from", find: 'import { APP_STORE_URL, PLAY_STORE_URL } from "@/lib/app";', replace: 'import { InstallWebApp } from "@/components/pwa/install-button";\nimport { APP_STORE_URL, PLAY_STORE_URL } from "@/lib/app";' },
  { label: "install button", done: "<InstallWebApp />", find: "            Download on the App Store\n          </a>\n", replace: "            Download on the App Store\n          </a>\n          <InstallWebApp />\n" },
]);

console.log(problems ? `\n${problems} problem(s): send this output to me.` : "\nAll edits applied. Now run: npm run build");
