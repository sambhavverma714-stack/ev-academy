import { JsonLd, breadcrumbSchema } from "@/lib/jsonld";
import { getCourses } from "@/lib/courses-server";
import { pageMetadata } from "@/lib/seo";
import { absoluteUrl } from "@/lib/site";
import CoursesContent from "./courses-content";

export const metadata = pageMetadata({
  title: "EV training programmes",
  description:
    "Browse EV Academy's programmes: high-voltage safety, battery diagnostics, charging systems, drive motors and inverters, and HV wiring repair. Compare level, duration and price.",
  path: "/courses",
});

export default async function CoursesPage() {
  const courses = await getCourses();

  return (
    <>
      <JsonLd
        data={[
          breadcrumbSchema([
            { name: "Home", path: "/" },
            { name: "Programmes", path: "/courses" },
          ]),
          {
            "@context": "https://schema.org",
            "@type": "ItemList",
            name: "EV Academy programmes",
            itemListElement: courses.map((c, i) => ({
              "@type": "ListItem",
              position: i + 1,
              name: c.title,
              url: absoluteUrl(`/courses/${c.id}`),
            })),
          },
        ]}
      />
      <CoursesContent courses={courses} />
    </>
  );
}
