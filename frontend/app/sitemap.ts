import type { MetadataRoute } from "next";
import { getCourses } from "@/lib/courses-server";
import { absoluteUrl } from "@/lib/site";

// Public pages only. Course pages come from the live catalogue, so a new programme is listed
// automatically. No lastModified dates: the code does not record when pages change.
const STATIC_PAGES = ["/", "/courses", "/about", "/app", "/faq", "/contact", "/verify-certificate", "/privacy", "/terms"];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const courses = await getCourses();
  return [
    ...STATIC_PAGES.map((path) => ({ url: absoluteUrl(path) })),
    ...courses.map((course) => ({ url: absoluteUrl(`/courses/${course.id}`) })),
  ];
}
