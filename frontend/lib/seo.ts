import type { Metadata } from "next";
import { SITE_NAME, absoluteUrl, truncate } from "./site";

interface PageMetaInput {
  title: string; // shown as "<title> · EV Academy" through the root template
  description: string;
  path: string; // e.g. "/courses/hv-safety"
}

// Unique title, description, canonical, Open Graph and Twitter tags for one public page.
export function pageMetadata({ title, description, path }: PageMetaInput): Metadata {
  const desc = truncate(description);
  const url = absoluteUrl(path);
  return {
    title,
    description: desc,
    alternates: { canonical: url },
    openGraph: { title: `${title} · ${SITE_NAME}`, description: desc, url, siteName: SITE_NAME, type: "website" },
    twitter: { card: "summary_large_image", title: `${title} · ${SITE_NAME}`, description: desc },
  };
}

// Pages that must never appear in search results (student area, admin, sign-in, checkout).
export const NO_INDEX: Metadata = {
  robots: { index: false, follow: false, googleBot: { index: false, follow: false } },
};
