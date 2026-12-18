import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Breadcrumbs } from "@/components/seo/breadcrumbs";
import { JsonLd, breadcrumbSchema } from "@/lib/jsonld";
import { getCourses } from "@/lib/courses-server";
import { getCmsAchievements, getCmsMilestones, getCmsTeam, getSiteSettings } from "@/lib/cms-server";
import { pageMetadata } from "@/lib/seo";
import { SITE_NAME, absoluteUrl } from "@/lib/site";
import { formatRupees } from "@/lib/utils";

export const metadata = pageMetadata({
  title: "About us",
  description:
    "EV Academy teaches electric-vehicle technicians high-voltage safety, batteries, charging, drive systems and HV wiring, and issues certificates anyone can verify online.",
  path: "/about",
});

export default async function AboutPage() {
  const [courses, settings, team, milestones, achievements] = await Promise.all([getCourses(), getSiteSettings(), getCmsTeam(), getCmsMilestones(), getCmsAchievements()]);
  const modules = courses.reduce((n, c) => n + c.moduleCount, 0);
  const hours = courses.reduce((n, c) => n + c.hours, 0);
  const passMarks = Array.from(new Set(courses.map((c) => c.passingScore)));
  const pass = passMarks.length === 1 ? `${passMarks[0]}%` : "the programme's pass mark";

  const steps = [
    { title: "Enrol", copy: "Create a student account, choose a programme and pay once at checkout. Access to the modules does not expire." },
    { title: "Study online", copy: "Work through the modules at your own pace. Your progress is saved to your account." },
    { title: "Pass the assessment", copy: `Completing every module unlocks the final assessment. You need ${pass} to pass, you can retake it as often as you need, and your best score is recorded.` },
    { title: "Train in the lab", copy: "Book a hands-on lab session in small groups from your student dashboard once you are enrolled." },
    { title: "Receive a certificate", copy: "Passing issues a certificate with a signed ID that anyone can check online." },
  ];

  return (
    <div className="bg-ink">
      <JsonLd
        data={[
          {
            "@context": "https://schema.org",
            "@type": "AboutPage",
            name: `About ${SITE_NAME}`,
            url: absoluteUrl("/about"),
            about: { "@id": absoluteUrl("/#organization") },
          },
          breadcrumbSchema([
            { name: "Home", path: "/" },
            { name: "About", path: "/about" },
          ]),
        ]}
      />

      <section className="relative overflow-hidden border-b border-white/10 pb-16 pt-32 sm:pt-40">
        <div className="pointer-events-none absolute inset-0 grid-lines opacity-30" />
        <div className="pointer-events-none absolute -top-40 right-0 h-[460px] w-[460px] rounded-full bg-accent/10 blur-[130px]" />
        <div className="relative mx-auto max-w-[1400px] px-5 sm:px-8">
          <Breadcrumbs trail={[{ name: "Home", href: "/" }, { name: "About" }]} />
          <h1 className="mt-8 display max-w-3xl text-[clamp(2.4rem,5.5vw,4.2rem)] text-white">
            About EV Academy.
          </h1>
          <p className="mt-6 max-w-2xl text-lg leading-relaxed text-white/60">
            EV Academy is a training academy for electric-vehicle technicians. We teach high-voltage safety,
            battery diagnostics, charging systems, drive motors and inverters, and high-voltage wiring repair,
            and we issue certificates that anyone can verify online.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-[1400px] px-5 py-20 sm:px-8 sm:py-24">
        <div className="grid gap-12 lg:grid-cols-[0.8fr_1.2fr]">
          <h2 className="display text-3xl text-white sm:text-4xl">Who are we?</h2>
          <div className="max-w-2xl space-y-5 text-base leading-relaxed text-white/60">
            <p>
              {SITE_NAME} offers {courses.length} programmes, with {modules} modules and {hours} hours of study
              in total. Each programme combines online modules, a final assessment and hands-on lab sessions.
            </p>
            <p>
              Safety comes first: isolation and protective equipment are taught in the Foundation programme,
              and the later programmes build on it.
            </p>
          </div>
        </div>
      </section>

      <section className="border-t border-white/10 bg-[#070a0e]">
        <div className="mx-auto max-w-[1400px] px-5 py-20 sm:px-8 sm:py-24">
          <h2 className="display text-3xl text-white sm:text-4xl">What do we teach?</h2>
          <div className="mt-10 grid gap-px bg-white/10 md:grid-cols-2 lg:grid-cols-3">
            {courses.map((course) => (
              <Link
                key={course.id}
                href={`/courses/${course.id}`}
                className="group flex flex-col justify-between bg-ink p-7 transition-colors hover:bg-[#0b0f15]"
              >
                <div>
                  <p className="eyebrow text-accent-soft">{course.level}</p>
                  <h3 className="mt-4 text-lg font-medium leading-snug text-white/90">{course.title}</h3>
                  <p className="mt-3 text-sm leading-relaxed text-white/50">{course.description}</p>
                </div>
                <p className="mt-6 flex items-center justify-between text-[10px] uppercase tracking-[0.18em] text-white/40">
                  <span>
                    {course.hours} hours · {course.moduleCount} modules · {formatRupees(course.price)}
                  </span>
                  <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
                </p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-[1400px] px-5 py-20 sm:px-8 sm:py-24">
        <h2 className="display text-3xl text-white sm:text-4xl">How do the programmes work?</h2>
        <ol className="mt-10 grid gap-px bg-white/10 md:grid-cols-2 lg:grid-cols-5">
          {steps.map((step, i) => (
            <li key={step.title} className="bg-ink p-6">
              <p className="font-mono text-[10px] tracking-widest text-white/30">{String(i + 1).padStart(2, "0")}</p>
              <h3 className="mt-4 text-base font-medium text-white/90">{step.title}</h3>
              <p className="mt-3 text-sm leading-relaxed text-white/50">{step.copy}</p>
            </li>
          ))}
        </ol>
      </section>

      {(settings?.mission || settings?.vision) && (
        <section className="border-t border-white/10 bg-[#070a0e]">
          <div className="mx-auto max-w-[1400px] px-5 py-20 sm:px-8 sm:py-24 grid gap-10 md:grid-cols-2">
            {settings?.mission && <div><p className="eyebrow text-accent-soft">Mission</p><h2 className="mt-4 display text-3xl text-white">Our mission</h2><p className="mt-5 text-white/60 leading-relaxed">{settings.mission}</p></div>}
            {settings?.vision && <div><p className="eyebrow text-accent-soft">Vision</p><h2 className="mt-4 display text-3xl text-white">Our vision</h2><p className="mt-5 text-white/60 leading-relaxed">{settings.vision}</p></div>}
          </div>
        </section>
      )}

      {milestones.length > 0 && (
        <section className="border-t border-white/10">
          <div className="mx-auto max-w-[1400px] px-5 py-20 sm:px-8 sm:py-24">
            <p className="eyebrow text-accent-soft">Journey</p>
            <h2 className="mt-4 display text-3xl text-white sm:text-4xl">Our journey</h2>
            <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {milestones.map((m: any) => (
                <div key={m.id} className="border border-white/10 bg-white/[0.02] p-6">
                  <p className="text-xs uppercase tracking-[0.18em] text-accent-soft">{m.year}</p>
                  <h3 className="mt-3 text-lg font-medium text-white/90">{m.title}</h3>
                  {m.description && <p className="mt-3 text-sm leading-relaxed text-white/55">{m.description}</p>}
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {achievements.length > 0 && (
        <section className="border-t border-white/10 bg-[#070a0e]">
          <div className="mx-auto max-w-[1400px] px-5 py-20 sm:px-8 sm:py-24">
            <p className="eyebrow text-accent-soft">Achievements</p>
            <h2 className="mt-4 display text-3xl text-white sm:text-4xl">Achievements</h2>
            <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {achievements.map((a: any) => (
                <div key={a.id} className="border border-white/10 bg-ink p-6">
                  {a.year && <p className="text-xs uppercase tracking-[0.18em] text-accent-soft">{a.year}</p>}
                  <h3 className="mt-3 text-lg font-medium text-white/90">{a.title}</h3>
                  {a.description && <p className="mt-3 text-sm leading-relaxed text-white/55">{a.description}</p>}
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {team.length > 0 && (
        <section className="border-t border-white/10">
          <div className="mx-auto max-w-[1400px] px-5 py-20 sm:px-8 sm:py-24">
            <p className="eyebrow text-accent-soft">Team</p>
            <h2 className="mt-4 display text-3xl text-white sm:text-4xl">Our team</h2>
            <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {team.map((m: any) => (
                <div key={m.id} className="border border-white/10 bg-white/[0.02] p-6">
                  {m.photoUrl ? <img src={m.photoUrl} alt={m.photoAlt || m.name} className="h-20 w-20 rounded-full object-cover border border-white/10 mb-4" loading="lazy" /> : <div className="h-20 w-20 rounded-full bg-white/10 mb-4" />}
                  <h3 className="text-lg font-medium text-white/90">{m.name}</h3>
                  {m.role && <p className="text-sm text-accent-soft mt-1">{m.role}</p>}
                  {m.bio && <p className="mt-3 text-sm leading-relaxed text-white/55">{m.bio}</p>}
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      <section className="border-t border-white/10 bg-[#070a0e]">
        <div className="mx-auto grid max-w-[1400px] gap-12 px-5 py-20 sm:px-8 sm:py-24 lg:grid-cols-[0.8fr_1.2fr]">
          <h2 className="display text-3xl text-white sm:text-4xl">How are certificates verified?</h2>
          <div className="max-w-2xl space-y-5 text-base leading-relaxed text-white/60">
            <p>
              Every certificate carries a unique ID and a digital signature. Anyone can enter the ID on the
              public Verify Certificate page, with no login needed.
            </p>
            <p>
              The page shows the holder&apos;s name, the programme, the issue date and the current status. A
              certificate the academy has revoked is shown as revoked, and a certificate whose signature does
              not match is flagged as possibly altered.
            </p>
            <Link
              href="/verify-certificate"
              className="inline-flex items-center gap-3 text-[10px] font-semibold uppercase tracking-[0.22em] text-accent-soft transition-colors hover:text-white"
            >
              Verify a certificate
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </section>

      <section className="border-t border-white/10">
        <div className="mx-auto flex max-w-[1400px] flex-col gap-6 px-5 py-16 sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <p className="max-w-lg text-lg font-medium text-white/80">
            Questions about a programme? Read the FAQ or send the academy a message.
          </p>
          <div className="flex flex-wrap gap-3">
            <Link
              href="/faq"
              className="border border-white/20 px-6 py-3.5 text-[10px] font-semibold uppercase tracking-[0.22em] text-white/70 transition-colors hover:border-white/50 hover:text-white"
            >
              Read the FAQ
            </Link>
            <Link
              href="/contact"
              className="bg-white px-6 py-3.5 text-[10px] font-semibold uppercase tracking-[0.22em] text-ink transition-colors hover:bg-accent-soft"
            >
              Contact us
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
