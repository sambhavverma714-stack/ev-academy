"use client";

import Link from "next/link";
import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  CheckCircle,
  ChevronDown,
  Clock,
  Lock,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { Breadcrumbs } from "@/components/seo/breadcrumbs";
import { FaqList } from "@/components/seo/faq-list";
import type { SeoCourse } from "@/lib/courses-server";
import type { FaqItem } from "@/lib/faq";
import { cn, formatRupees } from "@/lib/utils";

interface CourseDetailProps {
  course: SeoCourse;
  faqs: FaqItem[];
}

// The course data is fetched on the server, so the title, details and syllabus are already
// in the page HTML. Only the open/closed state of the curriculum list runs in the browser.
export default function CourseDetail({ course, faqs }: CourseDetailProps) {
  const courseId = course.id;
  const { title, level, hours, price, description, modules, passingScore } = course;
  const [openModule, setOpenModule] = useState<string | null>(modules[0]?.id ?? null);

  return (
    <div className="bg-ink">
      <section className="relative overflow-hidden border-b border-white/10 pb-16 pt-32 sm:pt-40">
        <div className="pointer-events-none absolute inset-0 grid-lines opacity-30" />
        <div className="pointer-events-none absolute -top-40 right-0 h-[460px] w-[460px] rounded-full bg-accent/10 blur-[130px]" />

        <div className="relative mx-auto max-w-[1400px] px-5 sm:px-8">
          <Breadcrumbs
            trail={[
              { name: "Home", href: "/" },
              { name: "Programmes", href: "/courses" },
              { name: title },
            ]}
          />

          <div className="mt-10 grid gap-12 lg:grid-cols-[1.35fr_0.65fr] lg:gap-16">
            <div>
              <div className="flex flex-wrap items-center gap-3">
                {level && (
                  <span className="border border-white/15 px-2.5 py-1 text-[9px] uppercase tracking-[0.2em] text-white/55">
                    {level}
                  </span>
                )}
                <span className="flex items-center gap-1.5 text-[9px] uppercase tracking-[0.2em] text-white/35">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  Lab-backed programme
                </span>
              </div>

              <h1 className="mt-7 display max-w-2xl text-[clamp(2.3rem,5vw,4rem)] text-white">
                {title}
              </h1>

              <p className="mt-6 max-w-xl text-base leading-relaxed text-white/50">{description}</p>

              <dl className="mt-10 grid max-w-lg grid-cols-3 gap-6 border-t border-white/10 pt-6">
                <div>
                  <dt className="text-[9px] uppercase tracking-[0.2em] text-white/30">Duration</dt>
                  <dd className="mt-1.5 text-sm text-white/80">{hours} hours</dd>
                </div>
                <div>
                  <dt className="text-[9px] uppercase tracking-[0.2em] text-white/30">Modules</dt>
                  <dd className="mt-1.5 text-sm text-white/80">
                    {course.moduleCount || "—"}
                  </dd>
                </div>
                <div>
                  <dt className="text-[9px] uppercase tracking-[0.2em] text-white/30">Pass mark</dt>
                  <dd className="mt-1.5 text-sm text-white/80">
                    {passingScore}%
                  </dd>
                </div>
              </dl>
            </div>

            {/* Enrolment panel */}
            <div className="lg:sticky lg:top-28 lg:self-start">
              <div className="relative">
                <div className="absolute -inset-px bg-gradient-to-b from-white/15 to-transparent cut-corner" />
                <div className="relative cut-corner border border-white/10 bg-[#080b10] p-7">
                  <p className="eyebrow text-white/35">Enrolment</p>
                  <div className="mt-5 flex items-end justify-between border-b border-white/10 pb-5">
                    <span className="text-4xl font-medium tracking-tight text-white">
                      {formatRupees(price)}
                    </span>
                    <span className="mb-1 text-[9px] uppercase tracking-[0.18em] text-white/30">
                      One-time
                    </span>
                  </div>

                  <div className="mt-5 space-y-3">
                    {[
                      "Lifetime access to the modules",
                      "Hands-on lab session booking",
                      "Assessment and verifiable certificate",
                    ].map((item) => (
                      <p key={item} className="flex items-start gap-2.5 text-[12px] text-white/55">
                        <CheckCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-accent-soft" />
                        {item}
                      </p>
                    ))}
                  </div>

                  <Link
                    href={`/checkout?course=${courseId}`}
                    className="group mt-7 flex items-center justify-between bg-white px-5 py-4 text-[10px] font-semibold uppercase tracking-[0.22em] text-ink transition-colors hover:bg-accent-soft"
                  >
                    Enrol in this programme
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                  </Link>
                  <Link
                    href={`/auth/login?course=${courseId}`}
                    className="mt-2.5 flex items-center justify-center border border-white/15 px-5 py-3.5 text-[10px] font-semibold uppercase tracking-[0.2em] text-white/60 transition-colors hover:border-white/40 hover:text-white"
                  >
                    Sign in to enrol
                  </Link>

                  <p className="mt-4 text-center text-[10px] leading-relaxed text-white/25">
                    Payment is made online at checkout.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-[1400px] px-5 py-20 sm:px-8 sm:py-24">
        <div className="grid gap-14 lg:grid-cols-[1.35fr_0.65fr] lg:gap-16">
          <div>
            <div className="flex items-end justify-between gap-4">
              <div>
                <p className="eyebrow text-white/35">Curriculum</p>
                <h2 className="mt-4 display text-3xl text-white sm:text-4xl">
                  What you will cover.
                </h2>
              </div>
              <span className="hidden text-[10px] uppercase tracking-[0.18em] text-white/25 sm:block">
                {course.moduleCount} modules
              </span>
            </div>

            {modules.length > 0 ? (
              <div className="mt-8 border-t border-white/10">
                {modules.map((module, index) => {
                  const isOpen = openModule === module.id;
                  return (
                    <div key={module.id} className="border-b border-white/10">
                      <button
                        type="button"
                        onClick={() => setOpenModule(isOpen ? null : module.id)}
                        aria-expanded={isOpen}
                        className="group flex w-full items-center gap-4 py-5 text-left"
                      >
                        <span className="font-mono text-[10px] tracking-widest text-white/25">
                          {String(index + 1).padStart(2, "0")}
                        </span>
                        <span
                          className={cn(
                            "flex-1 text-sm font-medium transition-colors sm:text-base",
                            isOpen ? "text-white" : "text-white/65 group-hover:text-white"
                          )}
                        >
                          {module.title}
                        </span>
                        <Lock className="h-3.5 w-3.5 text-white/20" aria-hidden="true" />
                        <ChevronDown
                          aria-hidden="true"
                          className={cn(
                            "h-4 w-4 text-white/30 transition-transform duration-300",
                            isOpen && "rotate-180 text-white/70"
                          )}
                        />
                      </button>

                      <AnimatePresence initial={false}>
                        {isOpen && (
                          <motion.div
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: "auto", opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                            className="overflow-hidden"
                          >
                            <p className="pb-6 pl-8 pr-2 text-[13px] leading-relaxed text-white/45">
                              Enrol to unlock this module&apos;s lessons, diagrams and assessment.
                            </p>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="mt-8 border border-dashed border-white/15 px-6 py-12 text-center">
                <p className="text-sm text-white/60">
                  The module list is not available right now. Please check again shortly.
                </p>
              </div>
            )}
          </div>

          <aside className="space-y-6">
            <div className="border border-white/10 bg-white/[0.02] p-6">
              <p className="eyebrow text-white/35">Final assessment</p>
              <p className="mt-4 text-sm leading-relaxed text-white/50">
                Complete every module, then pass the assessment at{" "}
                <span className="text-white">{passingScore}%</span>{" "}
                or above. You can retake it, and your best score is recorded.
              </p>
              <div className="mt-5 flex items-center gap-2 text-[10px] uppercase tracking-[0.18em] text-white/30">
                <Sparkles className="h-3.5 w-3.5 text-accent-soft" />
                {course.questionCount ?? "Final"} {course.questionCount ? "questions" : "assessment"}
              </div>
            </div>

            <div className="border border-white/10 bg-[#070a0e] p-6">
              <p className="eyebrow text-white/35">Lab session</p>
              <p className="mt-4 text-sm leading-relaxed text-white/50">
                Book a hands-on session in a dedicated bay once you are enrolled. Group sizes are
                capped so every student gets time on the equipment.
              </p>
              <div className="mt-5 flex items-center gap-2 text-[10px] uppercase tracking-[0.18em] text-white/30">
                <Clock className="h-3.5 w-3.5" />
                Booked from your dashboard
              </div>
            </div>
          </aside>
        </div>
      </section>

      <section className="border-t border-white/10">
        <div className="mx-auto grid max-w-[1400px] gap-12 px-5 py-20 sm:px-8 sm:py-24 lg:grid-cols-[0.8fr_1.2fr]">
          <div>
            <p className="eyebrow text-white/35">Before you enrol</p>
            <h2 className="mt-5 display text-3xl text-white sm:text-4xl">Questions about this programme.</h2>
          </div>
          <FaqList faqs={faqs} />
        </div>
      </section>

      <section className="border-t border-white/10 bg-[#070a0e]">
        <div className="mx-auto flex max-w-[1400px] flex-col gap-6 px-5 py-16 sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <div>
            <p className="eyebrow text-white/35">Ready when you are</p>
            <p className="mt-4 max-w-lg text-lg font-medium text-white/80">
              Enrol, work through the modules, then book your lab session.
            </p>
          </div>
          <Link
            href={`/checkout?course=${courseId}`}
            className="group inline-flex shrink-0 items-center gap-3 bg-white px-6 py-3.5 text-[10px] font-semibold uppercase tracking-[0.22em] text-ink transition-colors hover:bg-accent-soft"
          >
            Enrol — {formatRupees(price)}
            <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
          </Link>
        </div>
      </section>
    </div>
  );
}
