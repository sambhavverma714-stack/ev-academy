import type { Metadata } from "next";
import HomeContent from "./home-content";
import { JsonLd, faqSchema, organizationSchema } from "@/lib/jsonld";
import { getCourses } from "@/lib/courses-server";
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
  const faqs = homeFaqs(courses);

  return (
    <>
      <JsonLd data={[organizationSchema(courses), faqSchema(faqs)]} />
      <HomeContent courses={courses} faqs={faqs} />
    </>
  );
}
