import type { Metadata } from "next";
import { notFound } from "next/navigation";
import CourseDetail from "./course-detail";
import { JsonLd, breadcrumbSchema, courseSchema, faqSchema } from "@/lib/jsonld";
import { getCourse, getCourses } from "@/lib/courses-server";
import { courseFaqs } from "@/lib/faq";
import { pageMetadata } from "@/lib/seo";

type Props = { params: Promise<{ id: string }> };

// Programmes known at build time are generated as static pages; new ones render on first visit.
export async function generateStaticParams() {
  const courses = await getCourses();
  return courses.map((c) => ({ id: c.id }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const course = await getCourse(id);
  if (!course) return { title: "Programme not found", robots: { index: false, follow: false } };

  return pageMetadata({
    title: course.title,
    description: `${course.title}: ${course.level} EV programme, ${course.hours} hours, ${course.moduleCount} modules, with hands-on lab sessions and a verifiable certificate. ${course.description}`,
    path: `/courses/${course.id}`,
  });
}

export default async function CoursePage({ params }: Props) {
  const { id } = await params;
  const course = await getCourse(id);
  if (!course) notFound();

  const faqs = courseFaqs(course);

  return (
    <>
      <JsonLd
        data={[
          courseSchema(course),
          breadcrumbSchema([
            { name: "Home", path: "/" },
            { name: "Programmes", path: "/courses" },
            { name: course.title, path: `/courses/${course.id}` },
          ]),
          faqSchema(faqs),
        ]}
      />
      <CourseDetail course={course} faqs={faqs} />
    </>
  );
}
