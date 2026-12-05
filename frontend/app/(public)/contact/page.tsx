import { JsonLd, breadcrumbSchema } from "@/lib/jsonld";
import { pageMetadata } from "@/lib/seo";
import ContactContent from "./contact-content";

export const metadata = pageMetadata({
  title: "Contact",
  description:
    "Send a message to the EV Academy team with questions about programmes, lab sessions, enrolment or certificates.",
  path: "/contact",
});

export default function ContactPage() {
  return (
    <>
      <JsonLd
        data={breadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "Contact", path: "/contact" },
        ])}
      />
      <ContactContent />
    </>
  );
}
