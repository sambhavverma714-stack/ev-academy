import { Breadcrumbs } from '@/components/seo/breadcrumbs';
import { JsonLd, breadcrumbSchema } from '@/lib/jsonld';
import { getCmsPartners } from '@/lib/cms-server';
import { pageMetadata } from '@/lib/seo';

export const metadata = pageMetadata({
  title: 'Clients & Partners',
  description: 'Clients, partners, and alliances connected with EV Academy and Ricoz Innovation.',
  path: '/partners',
});

export default async function PartnersPage() {
  const partners = await getCmsPartners();
  const groups = ['client', 'partner', 'alliance'] as const;
  return (
    <div className="bg-ink">
      <JsonLd data={breadcrumbSchema([{ name: 'Home', path: '/' }, { name: 'Clients & Partners', path: '/partners' }])} />
      <section className="relative overflow-hidden border-b border-white/10 pb-16 pt-32 sm:pt-40">
        <div className="pointer-events-none absolute inset-0 grid-lines opacity-30" />
        <div className="relative mx-auto max-w-[1400px] px-5 sm:px-8">
          <Breadcrumbs trail={[{ name: 'Home', href: '/' }, { name: 'Clients & Partners' }]} />
          <h1 className="mt-8 display max-w-3xl text-[clamp(2.4rem,5.5vw,4.2rem)] text-white">Clients &amp; partners.</h1>
          <p className="mt-6 max-w-2xl text-lg leading-relaxed text-white/60">Organizations we work with and support through EV training and technology solutions.</p>
        </div>
      </section>
      <section className="mx-auto max-w-[1400px] px-5 py-20 sm:px-8 sm:py-24">
        {partners.length === 0 ? (
          <div className="border border-white/10 bg-white/[0.02] p-8 max-w-3xl">
            <h2 className="text-2xl font-semibold text-white">No partners listed yet</h2>
            <p className="mt-3 text-white/55">Client, partner, and alliance listings will appear here once they are added by the admin team.</p>
          </div>
        ) : (
          <div className="space-y-12">
            {groups.map((type) => {
              const items = partners.filter((p: any) => p.type === type);
              if (items.length === 0) return null;
              const label = type === 'client' ? 'Clients' : type === 'partner' ? 'Partners' : 'Alliances';
              return (
                <div key={type}>
                  <h2 className="text-2xl font-semibold text-white mb-6">{label}</h2>
                  <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                    {items.map((p: any) => (
                      <div key={p.id} className="border border-white/10 bg-white/[0.02] p-6">
                        {p.logoUrl ? <img src={p.logoUrl} alt={p.logoAlt || p.name} className="h-14 w-auto object-contain mb-4" loading="lazy" /> : <div className="h-14 mb-4 flex items-center text-white/30 text-sm">Logo</div>}
                        <h3 className="text-lg font-medium text-white/90">{p.name}</h3>
                        {p.description && <p className="mt-2 text-sm text-white/55">{p.description}</p>}
                        {p.website && <a href={p.website} target="_blank" rel="noopener noreferrer" className="mt-4 inline-block text-sm text-accent-soft hover:underline">Visit website</a>}
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
