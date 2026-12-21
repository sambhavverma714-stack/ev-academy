"use client";

import Link from "next/link";
import Image from "next/image";
import { useEffect, useState } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  ClipboardCheck,
  FlaskConical,
  Gauge,
  GraduationCap,
  Layers,
  Lock,
  Mail,
  Phone,
  Search,
  ShieldCheck,
  User,
} from "lucide-react";
import { Hero } from "@/components/interactive/hero";
import { Reveal } from "@/components/interactive/reveal";
import { Counter } from "@/components/interactive/counter";
import { SystemExplorer } from "@/components/interactive/system-explorer";
import { ProgrammeConfigurator } from "@/components/interactive/programme-configurator";
import { siteApi } from "@/lib/api";
import type { Programme } from "@/lib/catalogue";
import type { SeoCourse } from "@/lib/courses-server";
import type { FaqItem } from "@/lib/faq";
import { FaqList } from "@/components/seo/faq-list";
import { GetTheApp } from "@/components/sections/get-the-app";
import { formatRupees } from "@/lib/utils";
import { blogCoverAlt, blogCoverUrl } from "@/lib/blog";

interface CatalogueItem {
  id: string;
  title: string;
  shortTitle: string;
  level: Programme["level"];
  hours: number;
  moduleCount: number;
  questionCount: number;
  passingScore: number;
  price: number;
  description: string;
  rating?: { average: number | null; count: number } | null;
  syllabus: { id: string; title: string }[];
}

const TICKER = [
  "HV Safety",
  "Battery Diagnostics",
  "Charging Systems",
  "Drive Systems",
  "HV Wiring",
  "Lab Training",
  "Verifiable Certificates",
];

const PRINCIPLES = [
  {
    index: "01",
    title: "Safety before speed",
    copy: "High voltage is not a topic, it is a boundary. Isolation and PPE are taught first, in every programme.",
  },
  {
    index: "02",
    title: "Lab, not just lecture",
    copy: "Small cohorts work on real EV equipment in dedicated bays, guided by practising technicians.",
  },
  {
    index: "03",
    title: "Measured, not assumed",
    copy: "Every module ends in a check. Every programme ends in an assessment with a fixed pass mark.",
  },
  {
    index: "04",
    title: "Proof that travels",
    copy: "Certificates carry a signed ID, so an employer can confirm the result online in seconds.",
  },
];

interface HomeContentProps {
  courses: SeoCourse[];
  faqs: FaqItem[];
  latestPosts?: { id: string; title: string; slug: string; excerpt: string; coverImageUrl: string; coverImageAlt: string; publishedAt: string | null; readingMinutes: number; tags: string[] }[];
}

function VerifyForm() {
  const [id, setId] = useState("");
  return (
    <form
      action="/verify-certificate"
      method="get"
      className="mt-6 flex flex-col gap-3 sm:flex-row"
      aria-label="Verify a certificate"
    >
      <label className="sr-only" htmlFor="cert-id-home">
        Certificate ID
      </label>
      <input
        id="cert-id-home"
        name="id"
        value={id}
        onChange={(e) => setId(e.target.value)}
        placeholder="Enter certificate ID (e.g. EVT-2026-XXXXXX)"
        className="min-w-0 flex-1 border border-white/15 bg-white/[0.03] px-4 py-3 text-sm text-white placeholder:text-white/25 focus:border-accent-soft/60 focus:outline-none"
      />
      <button
        type="submit"
        className="inline-flex items-center justify-center gap-2 bg-white px-5 py-3 text-[10px] font-semibold uppercase tracking-[0.2em] text-ink transition-colors hover:bg-accent-soft"
      >
        <Search className="h-3.5 w-3.5" aria-hidden="true" />
        Check certificate
      </button>
    </form>
  );
}

export default function HomeContent({ courses: serverCourses, faqs, latestPosts = [] }: HomeContentProps) {
  // Catalogue is rendered on the server (real API data); reviews are optional and load in the browser.
  const courses: CatalogueItem[] = serverCourses.map((c) => ({
    id: c.id,
    title: c.title,
    shortTitle: c.title,
    level: c.level as Programme["level"],
    hours: c.hours,
    moduleCount: c.moduleCount,
    questionCount: c.questionCount ?? 0,
    passingScore: c.passingScore,
    price: c.price,
    description: c.description,
    rating: c.rating ?? null,
    syllabus: c.modules ?? [],
  }));
  const passMarks = Array.from(new Set(courses.map((c) => c.passingScore)));
  const singlePass = passMarks.length === 1 ? passMarks[0] : null;
  const totalModules = courses.reduce((n, c) => n + c.moduleCount, 0);
  const totalHours = courses.reduce((n, c) => n + c.hours, 0);
  const minHours = courses.length ? Math.min(...courses.map((c) => c.hours)) : 0;
  const maxHours = courses.length ? Math.max(...courses.map((c) => c.hours)) : 0;
  const foundation = courses.find((c) => c.level === "Foundation");
  // Numbers come from the live catalogue so they always match the programme pages
  const stats = [
    { value: courses.length, suffix: "", label: "Programmes" },
    { value: totalModules, suffix: "", label: "Modules" },
    { value: totalHours, suffix: "h", label: "Guided learning" },
    ...(singlePass !== null ? [{ value: singlePass, suffix: "%", label: "Pass mark" }] : []),
  ];

  const [reviews, setReviews] = useState<any[]>([]);
  const [openSyllabus, setOpenSyllabus] = useState<Record<string, boolean>>({});

  useEffect(() => {
    let cancelled = false;
    siteApi
      .getFeaturedReviews()
      .then((featured) => {
        if (!cancelled) setReviews(featured.reviews || []);
      })
      .catch(() => {
        // No reviews: the section simply stays hidden
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const visibleCourses = courses.slice(0, 5);
  const contactEmail = process.env.NEXT_PUBLIC_CONTACT_EMAIL?.trim();
  const contactPhone = process.env.NEXT_PUBLIC_CONTACT_PHONE?.trim();

  const accountFeatures = [
    { icon: BookOpen, text: "Study programme modules online at your own pace.", href: "/courses" as string | null },
    { icon: Gauge, text: "Track your progress as you complete each module.", href: null as string | null },
    { icon: ClipboardCheck, text: "Take the final assessment and see your recorded score.", href: null as string | null },
    { icon: CalendarDays, text: "Book hands-on lab sessions from your dashboard.", href: null as string | null },
    { icon: GraduationCap, text: "Receive a certificate with a public verification ID.", href: "/verify-certificate" as string | null },
    { icon: User, text: "Manage your profile and account settings.", href: null as string | null },
  ];

  return (
    <div className="bg-ink">
      <Hero />

      {/* Ticker */}
      <div className="relative overflow-hidden border-y border-white/10 bg-[#070a0e] py-4">
        <div className="marquee-track flex w-max items-center gap-10 whitespace-nowrap">
          {[0, 1].map((copy) => (
            <div key={copy} className="flex items-center gap-10" aria-hidden={copy === 1}>
              {TICKER.map((item) => (
                <span key={item + copy} className="flex items-center gap-10">
                  <span className="eyebrow text-white/35">{item}</span>
                  <span className="h-1 w-1 bg-accent/60" />
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>

      {/* Fact strip - live data */}
      <section className="border-b border-white/10 bg-ink" aria-label="Academy facts">
        <div className="mx-auto grid max-w-[1400px] grid-cols-2 gap-px bg-white/10 sm:grid-cols-3 lg:grid-cols-6">
          {[
            { value: String(courses.length), label: "Programmes" },
            { value: String(totalModules), label: "Modules" },
            { value: `${totalHours} h`, label: "Total study hours" },
            { value: singlePass !== null ? `${singlePass}%` : "See programme", label: "Pass mark" },
            { value: "Public ID", label: "Verifiable certificates" },
            { value: "Small groups", label: "Hands-on lab sessions" },
          ].map((item) => (
            <div key={item.label} className="bg-ink px-5 py-6 sm:px-6">
              <p className="text-lg font-medium text-white sm:text-xl">{item.value}</p>
              <p className="mt-1 text-[9px] uppercase tracking-[0.2em] text-white/35">{item.label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Academy statement */}
      <section className="relative overflow-hidden py-24 sm:py-32">
        <div className="mx-auto max-w-[1400px] px-5 sm:px-8">
          <div className="grid gap-14 lg:grid-cols-[1fr_1fr] lg:gap-24">
            <div>
              <Reveal>
                <p className="eyebrow text-white/35">The academy</p>
                <h2 className="mt-6 display text-4xl text-white sm:text-5xl">
                  Built for the people who keep electric vehicles on the road.
                </h2>
              </Reveal>

              <Reveal delay={0.1}>
                <p className="mt-8 max-w-md text-sm leading-relaxed text-white/50">
                  Electrification changed the workshop. It did not remove the need for judgement.
                  EV Academy teaches the systems, the measurements and the discipline that make
                  high-voltage work repeatable and safe.
                </p>
              </Reveal>

              <Reveal delay={0.15}>
                <div className="mt-10 grid grid-cols-3 gap-6 border-t border-white/10 pt-7">
                  {stats.map((stat) => (
                    <div key={stat.label}>
                      <p className="text-3xl font-medium text-white tabular-nums sm:text-4xl">
                        <Counter value={stat.value} suffix={stat.suffix} />
                      </p>
                      <p className="mt-1 text-[9px] uppercase tracking-[0.2em] text-white/35">
                        {stat.label}
                      </p>
                    </div>
                  ))}
                </div>
              </Reveal>
            </div>

            <div className="lg:pt-16">
              {PRINCIPLES.map((principle, index) => (
                <Reveal key={principle.index} delay={index * 0.07}>
                  <div className="group flex gap-6 border-t border-white/10 py-6 transition-colors hover:border-white/25">
                    <span className="font-mono text-[10px] tracking-widest text-accent-soft/80">
                      {principle.index}
                    </span>
                    <div>
                      <h3 className="text-base font-medium text-white/90">{principle.title}</h3>
                      <p className="mt-2 max-w-sm text-sm leading-relaxed text-white/45">
                        {principle.copy}
                      </p>
                    </div>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* What you get when you sign up */}
      <section className="border-t border-white/10 bg-[#070a0e] py-24 sm:py-32">
        <div className="mx-auto max-w-[1400px] px-5 sm:px-8">
          <Reveal>
            <p className="eyebrow text-white/35">Your account</p>
            <h2 className="mt-5 display text-4xl text-white sm:text-5xl">What you get when you sign up.</h2>
            <p className="mt-5 max-w-2xl text-sm leading-relaxed text-white/50">
              Creating an account is free. It gives you a student dashboard where your learning, bookings and certificates stay in one place.
            </p>
          </Reveal>
          <div className="mt-12 grid gap-px bg-white/10 sm:grid-cols-2 lg:grid-cols-3">
            {accountFeatures.map((item, i) => (
              <Reveal key={item.text} delay={(i % 3) * 0.05} className="bg-[#070a0e]">
                <div className="flex h-full gap-4 bg-[#080b10] p-6">
                  <item.icon className="mt-0.5 h-4 w-4 shrink-0 text-accent-soft" aria-hidden="true" />
                  <div>
                    <p className="text-sm leading-relaxed text-white/70">{item.text}</p>
                    {item.href && (
                      <Link href={item.href} className="mt-3 inline-flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-white/40 transition-colors hover:text-white">
                        View <ArrowRight className="h-3 w-3" />
                      </Link>
                    )}
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
          <Reveal delay={0.1}>
            <p className="mt-8 text-[12px] leading-relaxed text-white/40">
              You pay only when you enrol in a programme. The programme price is shown before checkout.
            </p>
          </Reveal>
        </div>
      </section>

      {/* System explorer */}
      <section className="border-t border-white/10 bg-ink py-24 sm:py-32">
        <div className="mx-auto max-w-[1400px] px-5 sm:px-8">
          <Reveal>
            <SystemExplorer />
          </Reveal>
        </div>
      </section>

      {/* Programme range */}
      <section className="border-t border-white/10 bg-[#070a0e] py-24 sm:py-32">
        <div className="mx-auto max-w-[1400px] px-5 sm:px-8">
          <Reveal>
            <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="eyebrow text-white/35">The range</p>
                <h2 className="mt-5 display text-4xl text-white sm:text-5xl">{courses.length} programmes.</h2>
                <p className="mt-5 max-w-2xl text-sm leading-relaxed text-white/50">
                  Each programme includes online modules, a final assessment, hands-on lab sessions, and a verifiable certificate when you pass.
                  {foundation ? (
                    <> <span className="text-white/70">Where should I start?</span> {foundation.title} is the Foundation-level programme and the recommended starting point. No prerequisite is required to enrol.</>
                  ) : (
                    <> No prerequisite is required to enrol. Start with the Foundation-level programme if you are new to electric vehicles.</>
                  )}
                </p>
              </div>
              <Link
                href="/courses"
                className="group inline-flex items-center gap-3 text-[10px] font-semibold uppercase tracking-[0.22em] text-white/50 transition-colors hover:text-white"
              >
                Full catalogue
                <span className="flex h-9 w-9 items-center justify-center border border-white/15 transition-colors group-hover:border-white/50">
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </span>
              </Link>
            </div>
          </Reveal>

          <div className="mt-12 grid gap-px bg-white/10 md:grid-cols-2 lg:grid-cols-3">
            {visibleCourses.map((course, index) => {
              const modCount = course.moduleCount;
              const hasSyllabus = course.syllabus.length > 0;
              const isOpen = !!openSyllabus[course.id];
              return (
                <Reveal key={course.id} delay={(index % 3) * 0.06} className="bg-ink">
                  <div className="group relative flex h-full flex-col justify-between overflow-hidden bg-[#080b10] p-7 transition-colors hover:bg-[#0b0f15]">
                    <span className="absolute inset-x-0 top-0 h-px origin-left scale-x-0 bg-gradient-to-r from-accent to-accent-soft transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-x-100" />
                    <div>
                      <div className="flex items-start justify-between gap-4">
                        <span className="font-mono text-[10px] tracking-widest text-white/25">
                          {String(index + 1).padStart(2, "0")}
                        </span>
                        <span className="border border-white/10 px-2 py-1 text-[9px] uppercase tracking-[0.18em] text-white/45">
                          {course.level}
                        </span>
                      </div>

                      <h3 className="mt-8 max-w-[18ch] text-xl font-medium leading-snug tracking-tight text-white/90">
                        <Link href={`/courses/${course.id}`} className="transition-colors hover:text-white">
                          {course.title}
                        </Link>
                      </h3>
                      <p className="mt-3 line-clamp-2 text-[13px] leading-relaxed text-white/40">
                        {course.description}
                      </p>

                      <div className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-2 text-[10px] uppercase tracking-[0.16em] text-white/35">
                        <span className="flex items-center gap-1.5">
                          <Gauge className="h-3.5 w-3.5" />
                          {course.hours} h
                        </span>
                        <span className="flex items-center gap-1.5">
                          <Layers className="h-3.5 w-3.5" />
                          {modCount} modules
                        </span>
                        <span className="flex items-center gap-1.5">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          {course.passingScore}% pass mark
                        </span>
                      </div>

                      {hasSyllabus && (
                        <div className="mt-5 border-t border-white/10 pt-4">
                          <button
                            type="button"
                            onClick={() => setOpenSyllabus((s) => ({ ...s, [course.id]: !s[course.id] }))}
                            className="flex w-full items-center justify-between gap-3 text-left text-[10px] font-semibold uppercase tracking-[0.18em] text-white/50 transition-colors hover:text-white"
                            aria-expanded={isOpen}
                            aria-controls={`syllabus-${course.id}`}
                          >
                            <span>What you will learn</span>
                            <span className="text-white/30">{isOpen ? "−" : "+"}</span>
                          </button>
                          {isOpen && (
                            <ul id={`syllabus-${course.id}`} className="mt-3 space-y-2">
                              {course.syllabus.map((m, mi) => (
                                <li key={m.id || mi} className="flex gap-3 text-[12px] leading-relaxed text-white/55">
                                  <span className="mt-0.5 font-mono text-[10px] text-white/25">{String(mi + 1).padStart(2, "0")}</span>
                                  <span>{m.title}</span>
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>
                      )}
                    </div>

                    <div className="mt-8">
                      <div className="flex items-end justify-between border-t border-white/10 pt-5">
                        <div>
                          <p className="text-[9px] uppercase tracking-[0.18em] text-white/30">One-time payment</p>
                          <p className="mt-1 text-lg font-medium text-white">{formatRupees(course.price)}</p>
                        </div>
                        <Link
                          href={`/courses/${course.id}`}
                          className="flex h-9 w-9 items-center justify-center border border-white/15 text-white/50 transition-all duration-500 hover:border-accent hover:bg-accent hover:text-white"
                          aria-label={`View ${course.title}`}
                        >
                          <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                      </div>
                    </div>
                  </div>
                </Reveal>
              );
            })}

            <Reveal delay={0.12} className="bg-ink">
              <Link
                href={foundation ? `/courses/${foundation.id}` : "/courses"}
                className="group flex h-full min-h-[300px] flex-col justify-between bg-[#05070a] p-7 transition-colors hover:bg-[#080c12]"
              >
                <div>
                  <p className="eyebrow text-white/30">Not sure yet?</p>
                  <h3 className="mt-10 display text-3xl text-white/80">
                    Start with the
                    <br />
                    foundation.
                  </h3>
                  <p className="mt-4 max-w-[26ch] text-[13px] leading-relaxed text-white/40">
                    {foundation
                      ? `${foundation.title} is the recommended entry point. No prerequisite is required.`
                      : "High-voltage safety is the entry point for every other discipline in the academy."}
                  </p>
                </div>
                <span className="mt-10 flex items-center gap-3 text-[10px] font-semibold uppercase tracking-[0.22em] text-white/50 group-hover:text-white">
                  Open the foundation programme
                  <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
                </span>
              </Link>
            </Reveal>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="border-t border-white/10 py-24 sm:py-32">
        <div className="mx-auto max-w-[1400px] px-5 sm:px-8">
          <Reveal>
            <p className="eyebrow text-white/35">How it works</p>
            <h2 className="mt-5 display text-4xl text-white sm:text-5xl">From enrolment to certificate.</h2>
          </Reveal>
          <div className="mt-12 grid gap-px bg-white/10 md:grid-cols-5">
            {[
              { step: "01", title: "Enrol and pay", text: "Create a free account, choose a programme, and pay once online to unlock it." },
              { step: "02", title: "Study modules", text: "Learn online at your own pace. Your progress is saved to your account." },
              { step: "03", title: "Pass the assessment", text: `Take the final assessment when you are ready. You need ${singlePass !== null ? `${singlePass}%` : "the pass mark shown on the programme"} to pass. Retakes are allowed and your best score is recorded.` },
              { step: "04", title: "Book a lab session", text: "Reserve a hands-on lab session in a small group from your student dashboard." },
              { step: "05", title: "Receive your certificate", text: "When you pass, a certificate with a signed ID is issued and can be verified online." },
            ].map((item, i) => (
              <Reveal key={item.step} delay={i * 0.05} className="bg-ink">
                <div className="h-full bg-[#080b10] p-6">
                  <span className="font-mono text-[10px] tracking-widest text-accent-soft/80">{item.step}</span>
                  <h3 className="mt-4 text-base font-medium text-white/90">{item.title}</h3>
                  <p className="mt-3 text-[13px] leading-relaxed text-white/45">{item.text}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Price and payment clarity */}
      <section className="border-t border-white/10 bg-[#070a0e] py-24 sm:py-32">
        <div className="mx-auto grid max-w-[1400px] gap-12 px-5 sm:px-8 lg:grid-cols-[1fr_1fr]">
          <Reveal>
            <p className="eyebrow text-white/35">Price and payment</p>
            <h2 className="mt-5 display text-4xl text-white sm:text-5xl">Clear pricing. No subscription.</h2>
            <p className="mt-6 max-w-lg text-sm leading-relaxed text-white/50">
              Each programme is a one-time payment in Indian rupees (INR). You pay online through Razorpay at checkout only when you decide to enrol.
            </p>
            <ul className="mt-8 space-y-3">
              {[
                "One-time payment per programme (no subscription).",
                "Pay only when you enrol — creating an account is free.",
                `Prices are shown on each programme page${courses.length ? ` (currently ${formatRupees(Math.min(...courses.map(c => c.price)))}–${formatRupees(Math.max(...courses.map(c => c.price)))}).` : "."}`,
                "Access to the programme does not expire after payment.",
              ].map((item) => (
                <li key={item} className="flex gap-3 text-sm text-white/65">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-accent-soft" aria-hidden="true" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </Reveal>
          <Reveal delay={0.1}>
            <div className="border border-white/10 bg-[#080b10] p-7 sm:p-8">
              <p className="eyebrow text-white/35">What the price includes</p>
              <ul className="mt-6 space-y-4">
                {[
                  "Access to the programme's online modules.",
                  "The final assessment, with retakes allowed and your best score recorded.",
                  "The ability to book hands-on lab sessions for the programme.",
                  "A verifiable certificate with a signed ID when you pass.",
                ].map((item) => (
                  <li key={item} className="flex gap-3 border-b border-white/8 pb-4 text-sm leading-relaxed text-white/60 last:border-0 last:pb-0">
                    <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-accent-soft" aria-hidden="true" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
              <p className="mt-6 text-[12px] leading-relaxed text-white/35">
                Payment is handled at checkout. For questions before paying, <Link href="/contact" className="text-white/60 underline decoration-white/20 underline-offset-4 hover:text-white">contact the academy</Link>.
              </p>
            </div>
          </Reveal>
        </div>
      </section>

      {/* Certification */}
      <section className="border-t border-white/10 py-24 sm:py-32">
        <div className="mx-auto max-w-[1400px] px-5 sm:px-8">
          <div className="grid gap-14 lg:grid-cols-[1fr_1.05fr] lg:items-start lg:gap-20">
            <Reveal>
              <p className="eyebrow text-white/35">Certification</p>
              <h2 className="mt-6 display text-4xl text-white sm:text-5xl">
                A certificate that checks out.
              </h2>
              <p className="mt-7 max-w-md text-sm leading-relaxed text-white/50">
                Each certificate carries a unique ID and a signed record. Anyone can enter that
                ID on the public registry and see whether the result is genuine. No login is needed.
              </p>

              <ul className="mt-9 space-y-4">
                {[
                  { icon: ShieldCheck, text: "Issued only after you pass the programme assessment" },
                  { icon: BadgeCheck, text: "Signed record with a unique certificate ID" },
                  { icon: Search, text: "Public check shows holder, programme, issue date, and status" },
                ].map((item) => (
                  <li key={item.text} className="flex items-center gap-3 text-sm text-white/60">
                    <item.icon className="h-4 w-4 shrink-0 text-accent-soft" aria-hidden="true" />
                    {item.text}
                  </li>
                ))}
              </ul>

              <div className="mt-10 border border-white/10 bg-white/[0.02] p-5 sm:p-6">
                <p className="text-sm font-medium text-white/85">Check a certificate now</p>
                <p className="mt-2 text-[13px] leading-relaxed text-white/45">
                  Enter a certificate ID to see if it is valid. The check shows the holder name, programme, issue date, and whether the certificate is valid or revoked. If the signature does not match, the result is flagged.
                </p>
                <VerifyForm />
                <p className="mt-3 text-[11px] text-white/30">
                  Or open the <Link href="/verify-certificate" className="text-white/55 underline decoration-white/20 underline-offset-4 hover:text-white">full verification page</Link>.
                </p>
              </div>
            </Reveal>

            <Reveal delay={0.1}>
              <div className="relative">
                <div className="absolute -inset-px bg-gradient-to-br from-white/15 via-white/5 to-transparent cut-corner" />
                <div className="relative cut-corner border border-white/10 bg-[#080b10] p-7 sm:p-9">
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="eyebrow text-white/35">Certificate of completion</p>
                      <p className="mt-4 text-2xl font-medium tracking-tight text-white">
                        EV Training Programme
                      </p>
                    </div>
                    <div className="grid h-14 w-14 grid-cols-4 gap-0.5 border border-white/15 p-1.5" aria-hidden="true">
                      {Array.from({ length: 16 }).map((_, index) => (
                        <span
                          key={index}
                          className={
                            index % 3 === 0 || index === 6 || index === 13
                              ? "bg-white/70"
                              : "bg-white/10"
                          }
                        />
                      ))}
                    </div>
                  </div>

                  <div className="mt-9 grid grid-cols-2 gap-6 border-t border-white/10 pt-6">
                    {[
                      ["Awarded to", "Student name"],
                      ["Certificate ID", "Unique signed ID"],
                      ["Issued", "On assessment pass"],
                      ["Verified by", "Public registry check"],
                    ].map(([label, value]) => (
                      <div key={label}>
                        <p className="text-[9px] uppercase tracking-[0.2em] text-white/30">{label}</p>
                        <p className="mt-1.5 text-xs text-white/70">{value}</p>
                      </div>
                    ))}
                  </div>

                  <div className="mt-8 flex items-center justify-between border-t border-white/10 pt-5">
                    <span className="text-[9px] uppercase tracking-[0.24em] text-white/25">
                      EV Academy · Registry
                    </span>
                    <span className="flex items-center gap-2 text-[9px] uppercase tracking-[0.2em] text-accent-soft">
                      <span className="h-1 w-1 rounded-full bg-accent-soft" />
                      Signed record
                    </span>
                  </div>
                </div>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* Security and privacy */}
      <section className="border-t border-white/10 bg-[#070a0e] py-24 sm:py-32">
        <div className="mx-auto max-w-[1400px] px-5 sm:px-8">
          <Reveal>
            <p className="eyebrow text-white/35">Security and privacy</p>
            <h2 className="mt-5 display text-4xl text-white sm:text-5xl">Your account, handled with care.</h2>
          </Reveal>
          <div className="mt-12 grid gap-px bg-white/10 md:grid-cols-2 lg:grid-cols-4">
            {[
              { icon: Lock, title: "Protected sign-in", text: "Passwords are stored as secure hashes, not as plain text. Sessions are signed and used to keep you logged in." },
              { icon: Mail, title: "Email verification", text: "After you register, we send a verification link to confirm your email address. Verification links are one-time and expire." },
              { icon: ShieldCheck, title: "Payment at checkout", text: "Programme payments are made online at checkout through Razorpay. EV Academy does not ask for card details on its own pages." },
              { icon: User, title: "Your data", text: "Your account stores your learning progress, bookings and certificates. Read how data is handled in our Privacy Policy." },
            ].map((item, i) => (
              <Reveal key={item.title} delay={i * 0.05} className="bg-[#070a0e]">
                <div className="h-full bg-[#080b10] p-6">
                  <item.icon className="h-4 w-4 text-accent-soft" aria-hidden="true" />
                  <h3 className="mt-4 text-sm font-medium text-white/90">{item.title}</h3>
                  <p className="mt-3 text-[13px] leading-relaxed text-white/45">{item.text}</p>
                </div>
              </Reveal>
            ))}
          </div>
          <Reveal delay={0.1}>
            <p className="mt-8 text-[12px] leading-relaxed text-white/40">
              Read the <Link href="/privacy" className="text-white/60 underline decoration-white/20 underline-offset-4 hover:text-white">Privacy Policy</Link> and <Link href="/terms" className="text-white/60 underline decoration-white/20 underline-offset-4 hover:text-white">Terms of Service</Link>.
            </p>
          </Reveal>
        </div>
      </section>

      {/* Reviews, when the academy has published some */}
      {reviews.length > 0 && (
        <section className="border-t border-white/10 py-24">
          <div className="mx-auto max-w-[1400px] px-5 sm:px-8">
            <Reveal>
              <p className="eyebrow text-white/35">Student feedback</p>
              <h2 className="mt-5 display text-4xl text-white sm:text-5xl">From the workshop.</h2>
            </Reveal>
            <div className="mt-12 grid gap-px bg-white/10 md:grid-cols-3">
              {reviews.slice(0, 3).map((review) => (
                <div key={review.id} className="bg-[#080b10] p-7">
                  <div className="flex gap-1 text-accent-soft">
                    {Array.from({ length: 5 }).map((_, index) => (
                      <span key={index} className={index < review.rating ? "opacity-100" : "opacity-20"}>
                        ★
                      </span>
                    ))}
                  </div>
                  <p className="mt-5 text-sm leading-relaxed text-white/60">“{review.comment}”</p>
                  <p className="mt-6 text-[10px] uppercase tracking-[0.18em] text-white/35">
                    {review.name} · {review.courseTitle}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Before you enrol / FAQ */}
      <section className="border-t border-white/10 py-24">
        <div className="mx-auto grid max-w-[1400px] gap-12 px-5 sm:px-8 lg:grid-cols-[0.8fr_1.2fr]">
          <Reveal>
            <p className="eyebrow text-white/35">Before you enrol</p>
            <h2 className="mt-6 display text-4xl text-white sm:text-5xl">Common questions.</h2>
            <p className="mt-5 max-w-sm text-sm leading-relaxed text-white/45">
              Not sure which programme fits? Start with the Foundation level, or contact the academy and we will point you to the right entry level.
            </p>
            <Link
              href="/contact"
              className="group mt-8 inline-flex items-center gap-3 text-[10px] font-semibold uppercase tracking-[0.22em] text-white/50 hover:text-white"
            >
              Talk to the academy
              <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
            </Link>
          </Reveal>

          <Reveal delay={0.1}>
            <FaqList faqs={faqs} />
          </Reveal>
        </div>
      </section>

      {/* Support strip */}
      <section className="border-t border-white/10 bg-[#070a0e] py-14">
        <div className="mx-auto flex max-w-[1400px] flex-col gap-6 px-5 sm:px-8 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="eyebrow text-white/35">Need help?</p>
            <h2 className="mt-4 text-2xl font-medium text-white sm:text-3xl">Talk to the academy before you enrol.</h2>
            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-white/45">
              If you have a question about programmes, payment, or your account, we can help you choose the right next step.
            </p>
          </div>
          <div className="flex flex-col gap-3 text-sm text-white/60">
            <Link href="/contact" className="inline-flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.2em] text-white/70 transition-colors hover:text-white">
              Contact page <ArrowRight className="h-3.5 w-3.5" />
            </Link>
            {contactEmail && (
              <a href={`mailto:${contactEmail}`} className="inline-flex items-center gap-2 hover:text-white">
                <Mail className="h-4 w-4 text-accent-soft" aria-hidden="true" />
                {contactEmail}
              </a>
            )}
            {contactPhone && (
              <a href={`tel:${contactPhone.replace(/\s+/g, "")}`} className="inline-flex items-center gap-2 hover:text-white">
                <Phone className="h-4 w-4 text-accent-soft" aria-hidden="true" />
                {contactPhone}
              </a>
            )}
          </div>
        </div>
      </section>

      {latestPosts.length > 0 && (
        <section className="border-t border-white/10 bg-[#070a0e] py-24">
          <div className="mx-auto max-w-[1400px] px-5 sm:px-8">
            <Reveal>
              <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <p className="eyebrow text-white/35">From the blog</p>
                  <h2 className="mt-5 display text-4xl text-white sm:text-5xl">Latest from the blog.</h2>
                </div>
                <Link href="/blog" className="group inline-flex items-center gap-3 text-[10px] font-semibold uppercase tracking-[0.22em] text-white/50 transition-colors hover:text-white">
                  All posts
                  <span className="flex h-9 w-9 items-center justify-center border border-white/15 transition-colors group-hover:border-white/50">
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </span>
                </Link>
              </div>
            </Reveal>
            <div className="mt-12 grid gap-px bg-white/10 md:grid-cols-3">
              {latestPosts.slice(0, 3).map((post) => (
                <Reveal key={post.id} className="bg-[#070a0e]">
                  <Link href={`/blog/${post.slug}`} className="group flex h-full flex-col bg-[#080b10] transition-colors hover:bg-[#0b0f15]">
                    <div className="relative aspect-[16/9] w-full overflow-hidden bg-white/5">
                      <Image
                        src={blogCoverUrl(post)}
                        alt={blogCoverAlt(post)}
                        fill
                        unoptimized
                        loading="lazy"
                        sizes="(max-width: 768px) 100vw, 33vw"
                        className="object-cover transition-transform duration-500 group-hover:scale-[1.02]"
                      />
                    </div>
                    <div className="flex flex-1 flex-col justify-between p-7">
                      <div>
                        <div className="flex flex-wrap gap-2">
                          {post.tags.slice(0, 2).map((tag) => (
                            <span key={tag} className="text-[9px] uppercase tracking-[0.18em] text-accent-soft/80">{tag}</span>
                          ))}
                        </div>
                        <h3 className="mt-5 text-xl font-medium leading-snug tracking-tight text-white/90 group-hover:text-white">{post.title}</h3>
                        <p className="mt-3 line-clamp-3 text-[13px] leading-relaxed text-white/45">{post.excerpt}</p>
                      </div>
                      <div className="mt-8 flex items-center justify-between border-t border-white/10 pt-4 text-[10px] uppercase tracking-[0.16em] text-white/35">
                        <span>{post.publishedAt ? new Date(post.publishedAt).toLocaleDateString("en-IN", { year: "numeric", month: "short", day: "numeric" }) : ""}</span>
                        <span>{post.readingMinutes} min read</span>
                      </div>
                    </div>
                  </Link>
                </Reveal>
              ))}
            </div>
          </div>
        </section>
      )}

      <GetTheApp />

      {/* Final CTA */}
      <section className="relative overflow-hidden border-t border-white/10">
        <div className="pointer-events-none absolute inset-0 grid-lines opacity-40" />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-ink to-transparent" />
        <div className="relative mx-auto max-w-[1400px] px-5 py-28 sm:px-8 sm:py-36">
          <Reveal>
            <p className="eyebrow text-white/35">Ready to start?</p>
            <h2 className="mt-7 max-w-3xl display text-[clamp(2.5rem,6vw,4.8rem)] text-white">
              Learn the systems.
              <span className="text-white/30"> Prove the skill.</span>
            </h2>
            <p className="mt-6 max-w-xl text-sm leading-relaxed text-white/50">
              Creating an account is free. You pay only when you enrol in a programme.
            </p>
            <div className="mt-10 flex flex-col gap-3 sm:flex-row">
              <Link
                href="/auth/register"
                className="group inline-flex items-center justify-center gap-3 bg-white px-8 py-4 text-[11px] font-semibold uppercase tracking-[0.22em] text-ink transition-colors hover:bg-accent-soft"
              >
                Create free account
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </Link>
              <Link
                href="/auth/login"
                className="inline-flex items-center justify-center gap-3 border border-white/20 px-8 py-4 text-[11px] font-semibold uppercase tracking-[0.22em] text-white/75 transition-colors hover:border-white/60 hover:text-white"
              >
                Log in
              </Link>
            </div>
            <p className="mt-6 text-[11px] text-white/30">
              By creating an account you agree to the <Link href="/terms" className="text-white/50 underline decoration-white/20 underline-offset-4 hover:text-white">Terms</Link> and <Link href="/privacy" className="text-white/50 underline decoration-white/20 underline-offset-4 hover:text-white">Privacy Policy</Link>.
            </p>
          </Reveal>
        </div>
      </section>
    </div>
  );
}
