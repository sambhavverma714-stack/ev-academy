import type { Metadata } from "next";
import { Suspense } from "react";
import { JsonLd, breadcrumbSchema } from "@/lib/jsonld";
import { pageMetadata } from "@/lib/seo";
import { absoluteUrl } from "@/lib/site";
import BlogListContent from "./blog-list-content";

const base = pageMetadata({
  title: "Blog",
  description: "Practical articles about EV safety, diagnostics, charging, drive systems, and technician training from EV Academy.",
  path: "/blog",
});

export const metadata: Metadata = {
  ...base,
  alternates: {
    ...(base.alternates || {}),
    types: { "application/rss+xml": absoluteUrl("/blog/rss.xml") },
  },
};

export default function BlogPage({ searchParams }: { searchParams: Promise<{ page?: string; tag?: string }> }) {
  return (
    <>
      <JsonLd data={breadcrumbSchema([{ name: "Home", path: "/" }, { name: "Blog", path: "/blog" }])} />
      <Suspense fallback={<div className="min-h-screen bg-white pt-32"><div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-gray-500">Loading blog…</div></div>}>
        <BlogListContent searchParams={searchParams} />
      </Suspense>
    </>
  );
}
