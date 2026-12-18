import type { Metadata } from 'next';
import { Suspense } from 'react';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { Breadcrumbs } from '@/components/seo/breadcrumbs';
import { JsonLd, breadcrumbSchema } from '@/lib/jsonld';
import { MarkdownPreview } from '@/components/blog/markdown';
import { CareerApplicationForm } from '@/components/forms/career-application-form';
import { getCmsJob } from '@/lib/cms-server';
import { pageMetadata } from '@/lib/seo';
import { absoluteUrl } from '@/lib/site';

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const job = await getCmsJob(slug);
  if (!job) return {};
  return pageMetadata({
    title: job.seoTitle || job.title,
    description: job.seoDescription || job.summary || `Apply for ${job.title} at EV Academy.`,
    path: `/careers/${job.slug}`,
  });
}

async function JobContent({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const job = await getCmsJob(slug);
  if (!job) notFound();

  const jobPosting = {
    '@context': 'https://schema.org',
    '@type': 'JobPosting',
    title: job.title,
    description: [job.summary, job.description, job.requirements].filter(Boolean).join('\n\n'),
    employmentType: job.type,
    hiringOrganization: { '@type': 'Organization', name: 'EV Academy', sameAs: absoluteUrl('/') },
    directApply: true,
    url: absoluteUrl(`/careers/${job.slug}`),
  };

  return (
    <div className="bg-ink">
      <JsonLd data={[breadcrumbSchema([{ name: 'Home', path: '/' }, { name: 'Careers', path: '/careers' }, { name: job.title, path: `/careers/${job.slug}` }]), jobPosting]} />
      <section className="relative overflow-hidden border-b border-white/10 pb-16 pt-32 sm:pt-40">
        <div className="pointer-events-none absolute inset-0 grid-lines opacity-30" />
        <div className="relative mx-auto max-w-[1400px] px-5 sm:px-8">
          <Breadcrumbs trail={[{ name: 'Home', href: '/' }, { name: 'Careers', href: '/careers' }, { name: job.title }]} />
          <Link href="/careers" className="mt-6 inline-flex items-center gap-2 text-sm text-white/60 hover:text-white"><ArrowLeft className="h-4 w-4" />Back to careers</Link>
          <h1 className="mt-6 display max-w-4xl text-[clamp(2.2rem,5vw,4rem)] text-white">{job.title}</h1>
          <p className="mt-4 text-sm uppercase tracking-[0.18em] text-white/45">{[job.department, job.type, job.location].filter(Boolean).join(' · ')}</p>
          {job.summary && <p className="mt-6 max-w-3xl text-lg leading-relaxed text-white/60">{job.summary}</p>}
        </div>
      </section>
      <section className="mx-auto max-w-[1400px] px-5 py-16 sm:px-8 grid gap-12 lg:grid-cols-[1fr_0.9fr]">
        <div>
          {job.description && <div className="mb-10"><h2 className="text-2xl font-semibold text-white mb-4">About the role</h2><MarkdownPreview content={job.description} /></div>}
          {job.requirements && <div className="mb-10"><h2 className="text-2xl font-semibold text-white mb-4">Requirements</h2><MarkdownPreview content={job.requirements} /></div>}
          {job.howToApply && <div className="mb-10"><h2 className="text-2xl font-semibold text-white mb-4">How to apply</h2><MarkdownPreview content={job.howToApply} /></div>}
        </div>
        <div>
          <h2 className="text-2xl font-semibold text-white mb-4">Apply for this role</h2>
          <CareerApplicationForm jobSlug={job.slug} jobTitle={job.title} />
        </div>
      </section>
    </div>
  );
}

export default function CareerDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  return (
    <Suspense fallback={<div className="min-h-screen bg-ink pt-32"><div className="max-w-4xl mx-auto px-4 text-white/50">Loading…</div></div>}>
      <JobContent params={params} />
    </Suspense>
  );
}
