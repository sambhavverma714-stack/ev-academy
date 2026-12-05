import type { MetadataRoute } from "next";
import { absoluteUrl } from "@/lib/site";

// Blocked from crawling: the API and the admin area.
// Student, sign-in and checkout pages are NOT blocked here on purpose: they carry a "noindex"
// tag instead, and a crawler can only obey that tag if it is allowed to fetch the page.
const DISALLOW = ["/api/", "/admin", "/admin/"];

// AI crawlers named explicitly. A bot-specific group replaces the "*" group, so the
// same Disallow list is repeated for each of them.
const AI_CRAWLERS = ["GPTBot", "ClaudeBot", "PerplexityBot", "Google-Extended"];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      { userAgent: "*", allow: "/", disallow: DISALLOW },
      ...AI_CRAWLERS.map((userAgent) => ({ userAgent, allow: "/", disallow: DISALLOW })),
    ],
    sitemap: absoluteUrl("/sitemap.xml"),
  };
}
