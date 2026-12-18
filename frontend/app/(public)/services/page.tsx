import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { Breadcrumbs } from '@/components/seo/breadcrumbs';
import { JsonLd, breadcrumbSchema } from '@/lib/jsonld';
import { getCourses } from '@/lib/courses-server';
import { getCmsServices, getSiteSettings } from '@/lib/cms-server';
import { pageMetadata } from '@/lib/seo';
import { absoluteUrl } from '@/lib/site';
import { formatRupees } from '@/lib/utils';

export const metadata = pageMetadata({
  title: 'Services & Programmes',
  description: 'Explore EV Academy training programmes and Ricoz technology services and solutions.',
  path: '/services',
});

export default async function ServicesPage() {
  const [courses, services, settings] = await Promise.all([getCourses(), getCmsServices(), getSiteSettings()]);
  return (
    <div className="bg-ink">
      <JsonLd data={breadcrumbSchema([{ name: 'Home', path: '/' }, { name: 'Services', path: '/services' }])} />
      <section className="relative overflow-hidden border-b border-white/10 pb-16 pt-32 sm:pt-40">
        <div className="pointer-events-none absolute inset-0 grid-lines opacity-30" />
        <div className="relative mx-auto max-w-[1400px] px-5 sm:px-8">
          <Breadcrumbs trail={[{ name: 'Home', href: '/' }, { name: 'Services' }]} />
          <h1 className="mt-8 display max-w-3xl text-[clamp(2.4rem,5.5vw,4.2rem)] text-white">Services &amp; programmes.</h1>
          <p className="mt-6 max-w-2xl text-lg leading-relaxed text-white/60">
            Practical EV training programmes from EV Academy{settings?.companyName ? `, by ${settings.companyName}` : ''}. Explore hands-on programmes and technology services.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-[1400px] px-5 py-20 sm:px-8 sm:py-24">
        <p className="eyebrow text-accent-soft">EV Academy programmes</p>
        <h2 className="mt-4 display text-3xl text-white sm:text-4xl">Training programmes</h2>
        <p className="mt-4 max-w-2xl text-white/60">Live programme details, pricing and availability come directly from the academy catalogue.</p>
        <div className="mt-10 grid gap-px bg-white/10 md:grid-cols-2 lg:grid-cols-3">
          {courses.map((course) => (
            <Link key={course.id} href={`/courses/${course.id}`} className="group flex flex-col justify-between bg-ink p-7 transition-colors hover:bg-[#0b0f15]">
              <div>
                <p className="eyebrow text-accent-soft">{course.level}</p>
                <h3 className="mt-4 text-lg font-medium leading-snug text-white/90">{course.title}</h3>
                <p className="mt-3 text-sm leading-relaxed text-white/50">{course.description}</p>
              </div>
              <p className="mt-6 flex items-center justify-between text-[10px] uppercase tracking-[0.18em] text-white/40">
                <span>{course.hours} hours · {course.moduleCount} modules · {formatRupees(course.price)}</span>
                <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
              </p>
            </Link>
          ))}
        </div>
      </section>

      {services.length > 0 && (
        <section className="border-t border-white/10 bg-[#070a0e]">
          <div className="mx-auto max-w-[1400px] px-5 py-20 sm:px-8 sm:py-24">
            <p className="eyebrow text-accent-soft">Solutions</p>
            <h2 className="mt-4 display text-3xl text-white sm:text-4xl">Services &amp; solutions</h2>
            <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {services.map((s: any) => (
                <Link key={s.id} href={`/services/${s.slug}`} className="group border border-white/10 bg-ink p-7 hover:bg-[#0b0f15] transition-colors">
                  {s.imageUrl && <img src={s.imageUrl} alt={s.imageAlt || s.title} className="mb-5 h-44 w-full object-cover border border-white/10" loading="lazy" />}
                  <h3 className="text-xl font-medium text-white/90">{s.title}</h3>
                  <p className="mt-3 text-sm leading-relaxed text-white/55">{s.summary}</p>
                  {Array.isArray(s.features) && s.features.length > 0 && (
                    <ul className="mt-4 space-y-2 text-sm text-white/60">
                      {s.features.slice(0, 4).map((f: string) => <li key={f} className="flex gap-2"><span className="text-accent-soft">•</span><span>{f}</span></li>)}
                    </ul>
                  )}
                  <p className="mt-6 flex items-center justify-between text-[10px] uppercase tracking-[0.18em] text-white/40">
                    <span>{s.priceLabel || 'Learn more'}</span>
                    <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
                  </p>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
