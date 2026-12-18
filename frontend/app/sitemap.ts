import type { MetadataRoute } from "next";
import { getCourses } from "@/lib/courses-server";
import { getAllPublicBlogPostsForSitemap } from "@/lib/blog-server";
import { getCmsJobs, getCmsServices } from "@/lib/cms-server";
import { absoluteUrl } from "@/lib/site";

// Public pages only. Course, blog and CMS detail pages come from live data.
const STATIC_PAGES = ["/", "/courses", "/services", "/blog", "/careers", "/about", "/partners", "/testimonials", "/faq", "/contact", "/app", "/verify-certificate", "/privacy", "/terms"];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [courses, posts, services, jobs] = await Promise.all([getCourses(), getAllPublicBlogPostsForSitemap(), getCmsServices(), getCmsJobs()]);
  return [
    ...STATIC_PAGES.map((path) => ({ url: absoluteUrl(path) })),
    ...courses.map((course) => ({ url: absoluteUrl(`/courses/${course.id}`) })),
    ...services.map((s: any) => ({ url: absoluteUrl(`/services/${s.slug}`) })),
    ...jobs.map((j: any) => ({ url: absoluteUrl(`/careers/${j.slug}`) })),
    ...posts.map((post) => ({
      url: absoluteUrl(`/blog/${post.slug}`),
      ...(post.updatedAt ? { lastModified: new Date(post.updatedAt) } : {}),
    })),
  ];
}
