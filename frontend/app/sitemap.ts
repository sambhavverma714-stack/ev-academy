import type { MetadataRoute } from "next";
import { getCourses } from "@/lib/courses-server";
import { getAllPublicBlogPostsForSitemap } from "@/lib/blog-server";
import { absoluteUrl } from "@/lib/site";

// Public pages only. Course and blog pages come from live data, so new content is listed
// automatically. No lastModified dates for static pages: the code does not record when they change.
const STATIC_PAGES = ["/", "/courses", "/blog", "/about", "/app", "/faq", "/contact", "/verify-certificate", "/privacy", "/terms"];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [courses, posts] = await Promise.all([getCourses(), getAllPublicBlogPostsForSitemap()]);
  return [
    ...STATIC_PAGES.map((path) => ({ url: absoluteUrl(path) })),
    ...courses.map((course) => ({ url: absoluteUrl(`/courses/${course.id}`) })),
    ...posts.map((post) => ({
      url: absoluteUrl(`/blog/${post.slug}`),
      ...(post.updatedAt ? { lastModified: new Date(post.updatedAt) } : {}),
    })),
  ];
}
