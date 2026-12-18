'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Loader2, Save } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { cmsAdminApi } from '@/lib/api';

export default function SettingsAdminPage() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const [form, setForm] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');

  useEffect(() => { if (!authLoading && (!user || user.role !== 'admin')) router.push('/auth/login'); }, [authLoading, user, router]);
  useEffect(() => { if (user?.role === 'admin') { cmsAdminApi.getSettings().then(r => { setForm(r.settings); setLoading(false); }).catch(e=>{setError(e.message); setLoading(false);}); } }, [user]);

  const set = (path: string, value: any) => {
    setForm((prev: any) => {
      const next = structuredClone(prev);
      const parts = path.split('.');
      let cur = next;
      for (let i=0;i<parts.length-1;i++) { cur[parts[i]] = cur[parts[i]] || {}; cur = cur[parts[i]]; }
      cur[parts[parts.length-1]] = value;
      return next;
    });
  };

  const save = async () => {
    setSaving(true); setError(''); setMsg('');
    try { const r = await cmsAdminApi.saveSettings(form); setForm(r.settings); setMsg('Settings saved. Public pages will update after revalidation.'); }
    catch (e:any) { setError(e.message || 'Save failed'); }
    finally { setSaving(false); }
  };

  if (authLoading || loading) return <div className="min-h-screen bg-white flex items-center justify-center"><Loader2 className="h-8 w-8 animate-spin text-blue-600" /></div>;
  if (!user || user.role !== 'admin' || !form) return null;

  const input = "w-full px-4 py-3 border border-gray-300 rounded-lg";
  const label = "block text-sm font-medium text-gray-700 mb-2";
  const ta = "w-full px-4 py-3 border border-gray-300 rounded-lg";

  return (
    <div className="min-h-screen bg-white">
      <main className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <Link href="/admin/dashboard" className="inline-flex items-center space-x-2 text-gray-600 hover:text-blue-600 mb-6"><ArrowLeft className="h-4 w-4" /><span>Back to Dashboard</span></Link>
        <div className="flex items-center justify-between gap-4 mb-8">
          <div><h1 className="text-3xl font-bold text-charcoal">Site Settings</h1><p className="text-gray-600 mt-1">Company profile, SEO defaults, announcement bar, and credit settings.</p></div>
          <button onClick={save} disabled={saving} className="inline-flex items-center gap-2 bg-blue-600 text-white px-5 py-3 rounded-lg hover:bg-blue-700 disabled:opacity-50"><Save className="h-4 w-4" />{saving ? 'Saving...' : 'Save settings'}</button>
        </div>
        {error && <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg text-red-800 text-sm">{error}</div>}
        {msg && <div className="mb-6 p-4 bg-green-50 border border-green-200 rounded-lg text-green-800 text-sm">{msg}</div>}

        <div className="space-y-8">
          <section className="border border-gray-200 rounded-lg p-6 space-y-4">
            <h2 className="text-xl font-semibold text-charcoal">Company profile</h2>
            <div className="grid md:grid-cols-2 gap-4">
              <div><label className={label}>Company name</label><input className={input} value={form.companyName||''} onChange={e=>set('companyName', e.target.value)} /></div>
              <div><label className={label}>Legal name</label><input className={input} value={form.legalName||''} onChange={e=>set('legalName', e.target.value)} /></div>
              <div><label className={label}>CIN</label><input className={input} value={form.cin||''} onChange={e=>set('cin', e.target.value)} /></div>
              <div><label className={label}>Tagline</label><input className={input} value={form.tagline||''} onChange={e=>set('tagline', e.target.value)} /></div>
            </div>
            <div><label className={label}>Short description (version 1)</label><textarea className={ta} rows={4} value={form.shortDescription||''} onChange={e=>set('shortDescription', e.target.value)} /></div>
            <div><label className={label}>Product Factory description (version 2)</label><textarea className={ta} rows={4} value={form.productFactoryDescription||''} onChange={e=>set('productFactoryDescription', e.target.value)} /></div>
            <div className="grid md:grid-cols-2 gap-4">
              <div><label className={label}>Mission</label><textarea className={ta} rows={3} value={form.mission||''} onChange={e=>set('mission', e.target.value)} /></div>
              <div><label className={label}>Vision</label><textarea className={ta} rows={3} value={form.vision||''} onChange={e=>set('vision', e.target.value)} /></div>
            </div>
          </section>

          <section className="border border-gray-200 rounded-lg p-6 space-y-4">
            <h2 className="text-xl font-semibold text-charcoal">Contact & address</h2>
            <div className="grid md:grid-cols-2 gap-4">
              <div><label className={label}>Email (leave empty to hide)</label><input className={input} value={form.email||''} onChange={e=>set('email', e.target.value)} /></div>
              <div><label className={label}>Phone (leave empty to hide)</label><input className={input} value={form.phone||''} onChange={e=>set('phone', e.target.value)} /></div>
              <div><label className={label}>Support hours</label><input className={input} value={form.supportHours||''} onChange={e=>set('supportHours', e.target.value)} /></div>
              <div><label className={label}>Map URL (https)</label><input className={input} value={form.mapUrl||''} onChange={e=>set('mapUrl', e.target.value)} /></div>
              <div><label className={label}>Address line 1</label><input className={input} value={form.address?.line1||''} onChange={e=>set('address.line1', e.target.value)} /></div>
              <div><label className={label}>Address line 2</label><input className={input} value={form.address?.line2||''} onChange={e=>set('address.line2', e.target.value)} /></div>
              <div><label className={label}>City</label><input className={input} value={form.address?.city||''} onChange={e=>set('address.city', e.target.value)} /></div>
              <div><label className={label}>State (leave empty if not confirmed)</label><input className={input} value={form.address?.state||''} onChange={e=>set('address.state', e.target.value)} /></div>
              <div><label className={label}>Postal code</label><input className={input} value={form.address?.postalCode||''} onChange={e=>set('address.postalCode', e.target.value)} /></div>
              <div><label className={label}>Country (leave empty if not confirmed)</label><input className={input} value={form.address?.country||''} onChange={e=>set('address.country', e.target.value)} /></div>
            </div>
          </section>

          <section className="border border-gray-200 rounded-lg p-6 space-y-4">
            <h2 className="text-xl font-semibold text-charcoal">Social links & credit</h2>
            <div className="grid md:grid-cols-2 gap-4">
              <div><label className={label}>Website</label><input className={input} value={form.socialLinks?.website||''} onChange={e=>set('socialLinks.website', e.target.value)} /></div>
              <div><label className={label}>LinkedIn</label><input className={input} value={form.socialLinks?.linkedin||''} onChange={e=>set('socialLinks.linkedin', e.target.value)} /></div>
              <div><label className={label}>X (Twitter)</label><input className={input} value={form.socialLinks?.x||''} onChange={e=>set('socialLinks.x', e.target.value)} /></div>
              <div><label className={label}>Instagram</label><input className={input} value={form.socialLinks?.instagram||''} onChange={e=>set('socialLinks.instagram', e.target.value)} /></div>
              <div><label className={label}>YouTube</label><input className={input} value={form.socialLinks?.youtube||''} onChange={e=>set('socialLinks.youtube', e.target.value)} /></div>
            </div>
            <label className="flex items-start gap-3 text-sm text-gray-700"><input type="checkbox" checked={!!form.builtByCreditEnabled} onChange={e=>set('builtByCreditEnabled', e.target.checked)} className="mt-1" /><span>Show "Built by Ricoz Innovation" credit in footer (OFF by default until confirmed)</span></label>
          </section>

          <section className="border border-gray-200 rounded-lg p-6 space-y-4">
            <h2 className="text-xl font-semibold text-charcoal">Announcement bar</h2>
            <label className="flex items-start gap-3 text-sm text-gray-700"><input type="checkbox" checked={!!form.announcement?.enabled} onChange={e=>set('announcement.enabled', e.target.checked)} className="mt-1" /><span>Enable announcement bar</span></label>
            <div className="grid md:grid-cols-2 gap-4">
              <div><label className={label}>Announcement text</label><input className={input} value={form.announcement?.text||''} onChange={e=>set('announcement.text', e.target.value)} /></div>
              <div><label className={label}>Link (optional)</label><input className={input} value={form.announcement?.link||''} onChange={e=>set('announcement.link', e.target.value)} /></div>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
