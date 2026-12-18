import type { Metadata } from 'next';
import { Suspense } from 'react';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { Breadcrumbs } from '@/components/seo/breadcrumbs';
import { JsonLd, breadcrumbSchema } from '@/lib/jsonld';
import { MarkdownPreview } from '@/components/blog/markdown';
import { getCmsService } from '@/lib/cms-server';
import { pageMetadata } from '@/lib/seo';

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const service = await getCmsService(slug);
  if (!service) return {};
  return pageMetadata({
    title: service.seoTitle || service.title,
    description: service.seoDescription || service.summary || service.title,
    path: `/services/${service.slug}`,
  });
}

async function ServiceContent({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const service = await getCmsService(slug);
  if (!service) notFound();
  return (
    <div className="bg-ink">
      <JsonLd data={breadcrumbSchema([{ name: 'Home', path: '/' }, { name: 'Services', path: '/services' }, { name: service.title, path: `/services/${service.slug}` }])} />
      <section className="relative overflow-hidden border-b border-white/10 pb-16 pt-32 sm:pt-40">
        <div className="pointer-events-none absolute inset-0 grid-lines opacity-30" />
        <div className="relative mx-auto max-w-[1400px] px-5 sm:px-8">
          <Breadcrumbs trail={[{ name: 'Home', href: '/' }, { name: 'Services', href: '/services' }, { name: service.title }]} />
          <Link href="/services" className="mt-6 inline-flex items-center gap-2 text-sm text-white/60 hover:text-white"><ArrowLeft className="h-4 w-4" />Back to services</Link>
          <h1 className="mt-6 display max-w-4xl text-[clamp(2.2rem,5vw,4rem)] text-white">{service.title}</h1>
          {service.summary && <p className="mt-6 max-w-3xl text-lg leading-relaxed text-white/60">{service.summary}</p>}
          {service.priceLabel && <p className="mt-4 text-sm uppercase tracking-[0.18em] text-accent-soft">{service.priceLabel}</p>}
        </div>
      </section>
      <section className="mx-auto max-w-[1400px] px-5 py-16 sm:px-8">
        {service.imageUrl && <img src={service.imageUrl} alt={service.imageAlt || service.title} className="mb-10 w-full max-w-4xl rounded border border-white/10 object-cover max-h-[520px]" />}
        {Array.isArray(service.features) && service.features.length > 0 && (
          <div className="mb-10 max-w-3xl">
            <h2 className="text-2xl font-semibold text-white mb-4">Key features</h2>
            <ul className="space-y-3">
              {service.features.map((f: string) => <li key={f} className="flex gap-3 text-white/70"><span className="text-accent-soft">•</span><span>{f}</span></li>)}
            </ul>
          </div>
        )}
        {service.description && (
          <div className="max-w-3xl prose prose-invert">
            <MarkdownPreview content={service.description} />
          </div>
        )}
      </section>
    </div>
  );
}

export default function ServiceDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  return (
    <Suspense fallback={<div className="min-h-screen bg-ink pt-32"><div className="max-w-4xl mx-auto px-4 text-white/50">Loading…</div></div>}>
      <ServiceContent params={params} />
    </Suspense>
  );
}
