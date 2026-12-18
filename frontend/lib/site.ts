// Single source of truth for site-wide facts used by metadata, sitemap, robots, llms.txt and JSON-LD.
// Set NEXT_PUBLIC_SITE_URL to the real domain when you deploy (see .env.example).

export const SITE_NAME = "EV Academy";
export const SITE_TAGLINE = "Precision training for electric mobility";
export const SITE_DESCRIPTION =
  "Professional training in high-voltage EV systems, battery technology, power electronics and electric drive systems. Earn verifiable certificates from a specialist EV engineering academy.";

export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/+$/, "");

// Server-side address of the Express API. API_URL (server only) wins over NEXT_PUBLIC_API_URL.
export const API_URL = (
  process.env.API_URL ||
  process.env.NEXT_PUBLIC_API_URL ||
  "http://localhost:5050"
).replace(/\/+$/, "");

if (process.env.NODE_ENV === "production" && !process.env.NEXT_PUBLIC_SITE_URL) {
  console.warn(
    "[seo] NEXT_PUBLIC_SITE_URL is not set. Canonical URLs, the sitemap and structured data will point to http://localhost:3000."
  );
}

export const absoluteUrl = (path = "/") => {
  if (/^https?:\/\//i.test(path)) return path;
  return SITE_URL + (path.startsWith("/") ? path : `/${path}`);
};

// Cuts text at a word boundary so meta descriptions stay within ~160 characters.
export function truncate(text: string, max = 158): string {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max - 1);
  return cut.slice(0, cut.lastIndexOf(" ")).replace(/[,;:.\-–]+$/, "") + "…";
}
