import { SITE_DESCRIPTION, SITE_NAME, absoluteUrl, truncate } from "./site";
import type { SeoCourse } from "./courses-server";
import type { FaqItem } from "./faq";

// Renders one or more JSON-LD blocks. "<" is escaped so content can never close the script tag.
export function JsonLd({ data }: { data: object | object[] }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }}
    />
  );
}

const provider = () => ({
  "@type": "EducationalOrganization",
  name: SITE_NAME,
  url: absoluteUrl("/"),
});

// Homepage. Only facts that exist in the code: name, URL, description and the programme catalogue.
export function organizationSchema(courses: SeoCourse[]) {
  const email = process.env.NEXT_PUBLIC_CONTACT_EMAIL?.trim();
  const phone = process.env.NEXT_PUBLIC_CONTACT_PHONE?.trim();
  const contactPoint =
    email
      ? {
          "@type": "ContactPoint",
          email: email.startsWith("mailto:") ? email : `mailto:${email}`,
          ...(phone ? { telephone: phone } : {}),
        }
      : undefined;

  const street = process.env.NEXT_PUBLIC_ORG_STREET?.trim();
  const city = process.env.NEXT_PUBLIC_ORG_CITY?.trim();
  const region = process.env.NEXT_PUBLIC_ORG_REGION?.trim();
  const postalCode = process.env.NEXT_PUBLIC_ORG_POSTAL?.trim();
  const country = process.env.NEXT_PUBLIC_ORG_COUNTRY?.trim();
  const address =
    street && city && region && postalCode && country
      ? {
          "@type": "PostalAddress",
          streetAddress: street,
          addressLocality: city,
          addressRegion: region,
          postalCode,
          addressCountry: country,
        }
      : undefined;

  return {
    "@context": "https://schema.org",
    "@type": "EducationalOrganization",
    "@id": absoluteUrl("/#organization"),
    name: SITE_NAME,
    url: absoluteUrl("/"),
    description: SITE_DESCRIPTION,
    ...(contactPoint ? { contactPoint } : {}),
    ...(address ? { address } : {}),
    hasOfferCatalog: {
      "@type": "OfferCatalog",
      name: "EV training programmes",
      itemListElement: courses.map((c) => ({
        "@type": "Course",
        name: c.title,
        url: absoluteUrl(`/courses/${c.id}`),
        description: truncate(c.description, 300),
      })),
    },
  };
}

// Course page. Price is included only when it came from the live API.
export function courseSchema(course: SeoCourse) {
  const url = absoluteUrl(`/courses/${course.id}`);
  return {
    "@context": "https://schema.org",
    "@type": "Course",
    name: course.title,
    description: course.description,
    url,
    inLanguage: "en",
    educationalLevel: course.level,
    provider: provider(),
    timeRequired: `PT${course.hours}H`,
    hasCourseInstance: {
      "@type": "CourseInstance",
      courseMode: "Blended",
      courseWorkload: `PT${course.hours}H`,
    },
    ...(course.source === "api" && course.price > 0
      ? {
          offers: {
            "@type": "Offer",
            price: course.price,
            priceCurrency: "INR",
            category: "Paid",
            url,
          },
        }
      : {}),
  };
}

export function breadcrumbSchema(trail: { name: string; path: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: trail.map((item, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: item.name,
      item: absoluteUrl(item.path),
    })),
  };
}

export function faqSchema(faqs: FaqItem[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((f) => ({
      "@type": "Question",
      name: f.q,
      acceptedAnswer: { "@type": "Answer", text: f.a },
    })),
  };
}
