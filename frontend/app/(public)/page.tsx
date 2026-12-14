import type { Metadata } from "next";
import HomeContent from "./home-content";
import { JsonLd, faqSchema, organizationSchema } from "@/lib/jsonld";
import { getCourse, getCourses } from "@/lib/courses-server";
import { getBlogPosts } from "@/lib/blog-server";
import { homeFaqs } from "@/lib/faq";
import { SITE_DESCRIPTION, SITE_NAME, SITE_TAGLINE, absoluteUrl } from "@/lib/site";

// The homepage title and description come from the root layout. Only the canonical and
// Open Graph URL are set here.
export const metadata: Metadata = {
  title: { absolute: `${SITE_NAME} · ${SITE_TAGLINE}` },
  description: SITE_DESCRIPTION,
  alternates: { canonical: absoluteUrl("/") },
};

export default async function HomePage() {
  const courses = await getCourses();
  // Fetch module titles for the "What you will learn" previews (real syllabus data).
  const detailed = await Promise.all(courses.map((c) => getCourse(c.id)));
  const coursesWithModules = courses.map((c, i) => {
    const d = detailed[i];
    return {
      ...c,
      modules: d?.modules?.length ? d.modules : c.modules,
      moduleCount: d?.moduleCount || c.moduleCount,
      questionCount: d?.questionCount ?? c.questionCount,
    };
  });
  const faqs = homeFaqs(coursesWithModules);
  const latestBlog = await getBlogPosts({ page: 1, limit: 3 });

  return (
    <>
      <JsonLd data={[organizationSchema(coursesWithModules), faqSchema(faqs)]} />
      <HomeContent courses={coursesWithModules} faqs={faqs} latestPosts={latestBlog.posts} />
    </>
  );
}
