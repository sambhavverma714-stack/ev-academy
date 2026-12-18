import Link from "next/link";
import { FaqList } from "@/components/seo/faq-list";
import { Breadcrumbs } from "@/components/seo/breadcrumbs";
import { JsonLd, breadcrumbSchema, faqSchema } from "@/lib/jsonld";
import { getCourses } from "@/lib/courses-server";
import { getCmsFaqs } from "@/lib/cms-server";
import { siteFaqs } from "@/lib/faq";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Frequently asked questions",
  description:
    "Answers about EV Academy programmes: what EV technician training is, how certification and verification work, lab sessions, payment, access and prerequisites.",
  path: "/faq",
});

export default async function FaqPage() {
  const [courses, cmsFaqs] = await Promise.all([getCourses(), getCmsFaqs()]);
  const faqs = cmsFaqs.length > 0
    ? cmsFaqs.map((f: any) => ({ question: f.question, answer: f.answer, category: f.category || 'General' }))
    : siteFaqs(courses);

  return (
    <div className="bg-ink">
      <JsonLd
        data={[
          faqSchema(faqs),
          breadcrumbSchema([
            { name: "Home", path: "/" },
            { name: "FAQ", path: "/faq" },
          ]),
        ]}
      />

      <section className="relative overflow-hidden border-b border-white/10 pb-14 pt-32 sm:pt-40">
        <div className="pointer-events-none absolute inset-0 grid-lines opacity-30" />
        <div className="relative mx-auto max-w-[1400px] px-5 sm:px-8">
          <Breadcrumbs trail={[{ name: "Home", href: "/" }, { name: "FAQ" }]} />
          <h1 className="mt-8 display max-w-3xl text-[clamp(2.4rem,5.5vw,4.2rem)] text-white">
            Frequently asked questions.
          </h1>
          <p className="mt-6 max-w-xl text-base leading-relaxed text-white/55">
            Short answers about the programmes, certification, lab sessions, payment and access.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-[1400px] px-5 py-16 sm:px-8 sm:py-24">
        <div className="max-w-3xl">
          <FaqList faqs={faqs} />
        </div>
      </section>

      <section className="border-t border-white/10 bg-[#070a0e]">
        <div className="mx-auto flex max-w-[1400px] flex-col gap-6 px-5 py-16 sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <div>
            <h2 className="display text-3xl text-white">Still have a question?</h2>
            <p className="mt-3 max-w-lg text-sm leading-relaxed text-white/55">
              Send the academy a message and we will point you to the right programme.
            </p>
          </div>
          <Link
            href="/contact"
            className="inline-flex shrink-0 items-center bg-white px-6 py-3.5 text-[10px] font-semibold uppercase tracking-[0.22em] text-ink transition-colors hover:bg-accent-soft"
          >
            Contact the academy
          </Link>
        </div>
      </section>
    </div>
  );
}
