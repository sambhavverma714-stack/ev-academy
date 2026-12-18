import Link from 'next/link';
import { ArrowRight, Briefcase } from 'lucide-react';
import { Breadcrumbs } from '@/components/seo/breadcrumbs';
import { JsonLd, breadcrumbSchema } from '@/lib/jsonld';
import { getCmsJobs } from '@/lib/cms-server';
import { pageMetadata } from '@/lib/seo';
import { TalentPoolForm } from '@/components/forms/career-application-form';

export const metadata = pageMetadata({
  title: 'Careers',
  description: 'Explore careers at EV Academy and Ricoz Innovation. View open roles or join our talent pool.',
  path: '/careers',
});

export default async function CareersPage() {
  const jobs = await getCmsJobs();
  return (
    <div className="bg-ink">
      <JsonLd data={breadcrumbSchema([{ name: 'Home', path: '/' }, { name: 'Careers', path: '/careers' }])} />
      <section className="relative overflow-hidden border-b border-white/10 pb-16 pt-32 sm:pt-40">
        <div className="pointer-events-none absolute inset-0 grid-lines opacity-30" />
        <div className="relative mx-auto max-w-[1400px] px-5 sm:px-8">
          <Breadcrumbs trail={[{ name: 'Home', href: '/' }, { name: 'Careers' }]} />
          <h1 className="mt-8 display max-w-3xl text-[clamp(2.4rem,5.5vw,4.2rem)] text-white">Careers.</h1>
          <p className="mt-6 max-w-2xl text-lg leading-relaxed text-white/60">
            Build practical skills and meaningful products with the EV Academy and Ricoz Innovation team.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-[1400px] px-5 py-20 sm:px-8 sm:py-24">
        <p className="eyebrow text-accent-soft">Open roles</p>
        <h2 className="mt-4 display text-3xl text-white sm:text-4xl">Current openings</h2>
        {jobs.length === 0 ? (
          <div className="mt-8 border border-white/10 bg-white/[0.02] p-8 max-w-3xl">
            <p className="text-white/80 text-lg font-medium">No open roles right now.</p>
            <p className="mt-3 text-white/55 leading-relaxed">We are not hiring for a specific role at the moment. You can still share your details below and we will keep them in our talent pool for future opportunities.</p>
          </div>
        ) : (
          <div className="mt-10 grid gap-4">
            {jobs.map((job: any) => (
              <Link key={job.id} href={`/careers/${job.slug}`} className="group border border-white/10 bg-white/[0.02] p-6 hover:bg-white/[0.04] transition-colors flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                  <h3 className="text-xl font-medium text-white/90">{job.title}</h3>
                  <p className="mt-2 text-sm text-white/50">{[job.department, job.type, job.location].filter(Boolean).join(' · ')}</p>
                  {job.summary && <p className="mt-3 text-sm text-white/60 max-w-3xl">{job.summary}</p>}
                </div>
                <span className="inline-flex items-center gap-2 text-[10px] uppercase tracking-[0.18em] text-white/50 group-hover:text-white">View role <ArrowRight className="h-3.5 w-3.5" /></span>
              </Link>
            ))}
          </div>
        )}
      </section>

      <section className="border-t border-white/10 bg-[#070a0e]">
        <div className="mx-auto max-w-[1400px] px-5 py-20 sm:px-8 sm:py-24 grid gap-12 lg:grid-cols-[0.9fr_1.1fr]">
          <div>
            <p className="eyebrow text-accent-soft">Talent pool</p>
            <h2 className="mt-4 display text-3xl text-white sm:text-4xl">Join our talent pool</h2>
            <p className="mt-5 text-white/60 leading-relaxed max-w-xl">Share your details and resume link. If a suitable role opens, the team can reach out.</p>
            <div className="mt-8 flex items-center gap-3 text-white/50 text-sm"><Briefcase className="h-4 w-4 text-accent-soft" /><span>Your information is used only for recruitment-related communication.</span></div>
          </div>
          <TalentPoolForm />
        </div>
      </section>
    </div>
  );
}
