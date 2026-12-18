import { Breadcrumbs } from '@/components/seo/breadcrumbs';
import { JsonLd, breadcrumbSchema } from '@/lib/jsonld';
import { getCmsTestimonials } from '@/lib/cms-server';
import { pageMetadata } from '@/lib/seo';

export const metadata = pageMetadata({
  title: 'Testimonials & Reviews',
  description: 'Feedback and success stories from EV Academy learners and partners.',
  path: '/testimonials',
});

export default async function TestimonialsPage() {
  const testimonials = await getCmsTestimonials();
  const rated = testimonials.filter((t: any) => typeof t.rating === 'number');
  const avg = rated.length ? (rated.reduce((s: number, t: any) => s + t.rating, 0) / rated.length) : null;

  return (
    <div className="bg-ink">
      <JsonLd data={breadcrumbSchema([{ name: 'Home', path: '/' }, { name: 'Testimonials', path: '/testimonials' }])} />
      <section className="relative overflow-hidden border-b border-white/10 pb-16 pt-32 sm:pt-40">
        <div className="pointer-events-none absolute inset-0 grid-lines opacity-30" />
        <div className="relative mx-auto max-w-[1400px] px-5 sm:px-8">
          <Breadcrumbs trail={[{ name: 'Home', href: '/' }, { name: 'Testimonials' }]} />
          <h1 className="mt-8 display max-w-3xl text-[clamp(2.4rem,5.5vw,4.2rem)] text-white">Testimonials &amp; reviews.</h1>
          <p className="mt-6 max-w-2xl text-lg leading-relaxed text-white/60">Real feedback from learners and partners. Only verified, permission-confirmed testimonials are shown here.</p>
          {avg !== null && <p className="mt-4 text-sm text-accent-soft">Average rating: {avg.toFixed(1)} / 5 ({rated.length} rated review{rated.length === 1 ? '' : 's'})</p>}
        </div>
      </section>
      <section className="mx-auto max-w-[1400px] px-5 py-20 sm:px-8 sm:py-24">
        {testimonials.length === 0 ? (
          <div className="border border-white/10 bg-white/[0.02] p-8 max-w-3xl">
            <h2 className="text-2xl font-semibold text-white">No testimonials published yet</h2>
            <p className="mt-3 text-white/55">When permission-confirmed testimonials are added by the admin team, they will appear here. EV Academy does not publish fabricated reviews.</p>
          </div>
        ) : (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {testimonials.map((t: any) => (
              <article key={t.id} className="border border-white/10 bg-white/[0.02] p-6">
                <div className="flex items-center gap-3 mb-4">
                  {t.photoUrl ? <img src={t.photoUrl} alt={t.photoAlt || t.name} className="h-12 w-12 rounded-full object-cover border border-white/10" loading="lazy" /> : <div className="h-12 w-12 rounded-full bg-white/10 flex items-center justify-center text-white/60 text-sm">{String(t.name || '?').slice(0,1)}</div>}
                  <div>
                    <p className="font-medium text-white/90">{t.name}</p>
                    <p className="text-xs text-white/45">{[t.role, t.company].filter(Boolean).join(' · ')}</p>
                  </div>
                </div>
                {typeof t.rating === 'number' && <p className="text-accent-soft text-sm mb-3">{'★'.repeat(t.rating)}{'☆'.repeat(5 - t.rating)}</p>}
                <p className="text-white/70 leading-relaxed">“{t.quote}”</p>
                {t.story && <p className="mt-4 text-sm text-white/55 leading-relaxed">{t.story}</p>}
                {t.source && <p className="mt-4 text-xs text-white/35">Source: {t.source}</p>}
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
