'use client';

import { Suspense, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { ArrowLeft, Loader2, Plus, Save, Trash2 } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { cmsAdminApi } from '@/lib/api';
import { hasPermission, isStaffRole } from '@/lib/permissions';

type Field = { key: string; label: string; type?: 'text'|'textarea'|'number'|'select'|'checkbox'|'url'|'list'; placeholder?: string; options?: string[]; required?: boolean };

const CONFIG: Record<string, { title: string; collection: string; permission: string; fields: Field[]; defaults: any }> = {
  services: { title: 'Services', collection: 'services', permission: 'services.manage', defaults: { title:'', slug:'', summary:'', description:'', features:[], priceLabel:'', imageUrl:'', imageAlt:'', order:0, status:'draft', seoTitle:'', seoDescription:'' }, fields: [
    { key:'title', label:'Title', required:true }, { key:'slug', label:'Slug', required:true }, { key:'summary', label:'Summary', type:'textarea' }, { key:'description', label:'Description (Markdown)', type:'textarea' }, { key:'features', label:'Features (one per line)', type:'list' }, { key:'priceLabel', label:'Price label (or "Contact us for a quote")' }, { key:'imageUrl', label:'Image URL', type:'url' }, { key:'imageAlt', label:'Image alt text' }, { key:'order', label:'Order', type:'number' }, { key:'status', label:'Status', type:'select', options:['draft','published'] }, { key:'seoTitle', label:'SEO title' }, { key:'seoDescription', label:'SEO description', type:'textarea' },
  ]},
  faqs: { title: 'FAQs', collection: 'faqs', permission: 'faqs.manage', defaults: { question:'', answer:'', category:'General', order:0, status:'draft' }, fields: [
    { key:'question', label:'Question', type:'textarea', required:true }, { key:'answer', label:'Answer (40-60 words, direct answer first)', type:'textarea', required:true }, { key:'category', label:'Category' }, { key:'order', label:'Order', type:'number' }, { key:'status', label:'Status', type:'select', options:['draft','published'] },
  ]},
  partners: { title: 'Clients & Partners', collection: 'partners', permission: 'partners.manage', defaults: { name:'', type:'partner', logoUrl:'', logoAlt:'', website:'', description:'', order:0, status:'draft' }, fields: [
    { key:'name', label:'Name', required:true }, { key:'type', label:'Type', type:'select', options:['client','partner','alliance'] }, { key:'logoUrl', label:'Logo URL', type:'url' }, { key:'logoAlt', label:'Logo alt text' }, { key:'website', label:'Website URL', type:'url' }, { key:'description', label:'Description', type:'textarea' }, { key:'order', label:'Order', type:'number' }, { key:'status', label:'Status', type:'select', options:['draft','published'] },
  ]},
  testimonials: { title: 'Testimonials', collection: 'testimonials', permission: 'testimonials.manage', defaults: { name:'', role:'', company:'', photoUrl:'', photoAlt:'', quote:'', story:'', rating:'', source:'', permissionConfirmed:false, order:0, status:'draft' }, fields: [
    { key:'name', label:'Name', required:true }, { key:'role', label:'Role / title' }, { key:'company', label:'Company' }, { key:'photoUrl', label:'Photo URL', type:'url' }, { key:'photoAlt', label:'Photo alt text' }, { key:'quote', label:'Quote', type:'textarea', required:true }, { key:'story', label:'Success story (optional)', type:'textarea' }, { key:'rating', label:'Rating (1-5, optional)', type:'number' }, { key:'source', label:'Source (e.g. email, LinkedIn)' }, { key:'permissionConfirmed', label:'Permission confirmed (required to publish)', type:'checkbox' }, { key:'order', label:'Order', type:'number' }, { key:'status', label:'Status', type:'select', options:['draft','published'] },
  ]},
  team: { title: 'Team Members', collection: 'team', permission: 'pages.manage', defaults: { name:'', role:'', bio:'', photoUrl:'', photoAlt:'', linkedin:'', email:'', order:0, status:'draft' }, fields: [
    { key:'name', label:'Name', required:true }, { key:'role', label:'Role/title' }, { key:'bio', label:'Bio', type:'textarea' }, { key:'photoUrl', label:'Photo URL', type:'url' }, { key:'photoAlt', label:'Photo alt text' }, { key:'linkedin', label:'LinkedIn URL', type:'url' }, { key:'email', label:'Email' }, { key:'order', label:'Order', type:'number' }, { key:'status', label:'Status', type:'select', options:['draft','published'] },
  ]},
  milestones: { title: 'Milestones', collection: 'milestones', permission: 'pages.manage', defaults: { year:'', title:'', description:'', order:0, status:'draft' }, fields: [
    { key:'year', label:'Year / date label' }, { key:'title', label:'Title', required:true }, { key:'description', label:'Description', type:'textarea' }, { key:'order', label:'Order', type:'number' }, { key:'status', label:'Status', type:'select', options:['draft','published'] },
  ]},
  achievements: { title: 'Achievements', collection: 'achievements', permission: 'pages.manage', defaults: { title:'', description:'', year:'', order:0, status:'draft' }, fields: [
    { key:'title', label:'Title', required:true }, { key:'description', label:'Description', type:'textarea' }, { key:'year', label:'Year' }, { key:'order', label:'Order', type:'number' }, { key:'status', label:'Status', type:'select', options:['draft','published'] },
  ]},
  careers: { title: 'Careers / Jobs', collection: 'jobs', permission: 'careers.manage', defaults: { title:'', slug:'', type:'full-time', location:'', department:'', summary:'', description:'', requirements:'', howToApply:'', closingDate:'', order:0, status:'draft', seoTitle:'', seoDescription:'' }, fields: [
    { key:'title', label:'Job title', required:true }, { key:'slug', label:'Slug', required:true }, { key:'type', label:'Type', type:'select', options:['full-time','part-time','internship','contract'] }, { key:'location', label:'Location' }, { key:'department', label:'Department' }, { key:'summary', label:'Summary', type:'textarea' }, { key:'description', label:'Description (Markdown)', type:'textarea' }, { key:'requirements', label:'Requirements (Markdown)', type:'textarea' }, { key:'howToApply', label:'How to apply', type:'textarea' }, { key:'closingDate', label:'Closing date (YYYY-MM-DD)' }, { key:'order', label:'Order', type:'number' }, { key:'status', label:'Status', type:'select', options:['draft','published'] }, { key:'seoTitle', label:'SEO title' }, { key:'seoDescription', label:'SEO description', type:'textarea' },
  ]},
  'pages-content': { title: 'Pages (Privacy / Terms / Legal)', collection: 'pages', permission: 'pages.manage', defaults: { title:'', slug:'', body:'', effectiveDate:'', status:'draft', seoTitle:'', seoDescription:'' }, fields: [
    { key:'title', label:'Title', required:true }, { key:'slug', label:'Slug (e.g. privacy-policy, terms-of-service)', required:true }, { key:'body', label:'Body (Markdown)', type:'textarea', required:true }, { key:'effectiveDate', label:'Effective date' }, { key:'status', label:'Status', type:'select', options:['draft','published'] }, { key:'seoTitle', label:'SEO title' }, { key:'seoDescription', label:'SEO description', type:'textarea' },
  ]},
};

function GenericCmsAdminPageInner() {
  const params = useParams<{ collection: string }>();
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const key = String(params.collection || '');
  const cfg = CONFIG[key];
  const allowed = !!cfg && hasPermission(user?.role, cfg.permission);

  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState<any | null>(null);
  const [form, setForm] = useState<any>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => { if (!authLoading && (!user || !isStaffRole(user.role))) router.push('/auth/login'); }, [authLoading, user, router]);
  useEffect(() => { if (!authLoading && user && cfg && !allowed) router.push('/admin/dashboard'); }, [authLoading, user, cfg, allowed, router]);

  const load = async () => {
    if (!cfg) return;
    setLoading(true); setError('');
    try { const res = await cmsAdminApi.list(cfg.collection); setItems(res.items || []); }
    catch (e: any) { setError(e.message || 'Failed to load'); }
    finally { setLoading(false); }
  };

  useEffect(() => { if (user && allowed) load(); }, [user, allowed, key]);

  const startNew = () => { setEditing(null); setForm({ ...cfg!.defaults }); };
  const startEdit = (item: any) => {
    setEditing(item);
    const f: any = {};
    for (const field of cfg!.fields) {
      const v = item[field.key];
      if (field.type === 'list') f[field.key] = Array.isArray(v) ? v.join('\n') : '';
      else if (field.type === 'checkbox') f[field.key] = !!v;
      else f[field.key] = v ?? '';
    }
    // keep unknown defaults
    for (const k of Object.keys(cfg!.defaults)) if (!(k in f)) f[k] = item[k] ?? cfg!.defaults[k];
    setForm(f);
  };

  const save = async () => {
    if (!cfg || !form) return;
    setSaving(true); setError('');
    try {
      const body: any = { ...form };
      for (const field of cfg.fields) {
        if (field.type === 'list') body[field.key] = String(form[field.key] || '').split('\n').map((s:string)=>s.trim()).filter(Boolean);
        if (field.type === 'number') body[field.key] = form[field.key] === '' ? '' : Number(form[field.key]);
        if (field.type === 'checkbox') body[field.key] = !!form[field.key];
      }
      if (editing?.id) await cmsAdminApi.update(cfg.collection, editing.id, body);
      else await cmsAdminApi.create(cfg.collection, body);
      setForm(null); setEditing(null);
      await load();
    } catch (e: any) { setError(e.message || 'Save failed'); }
    finally { setSaving(false); }
  };

  const remove = async (item: any) => {
    if (!cfg || !confirm('Delete this item?')) return;
    try { await cmsAdminApi.remove(cfg.collection, item.id); await load(); } catch (e: any) { setError(e.message || 'Delete failed'); }
  };

  if (!cfg) return <div className="min-h-screen bg-white pt-24 px-6">Unknown collection.</div>;
  if (authLoading || loading) return <div className="min-h-screen bg-white flex items-center justify-center"><Loader2 className="h-8 w-8 animate-spin text-blue-600" /></div>;
  if (!user || !allowed) return null;

  return (
    <div className="min-h-screen bg-white">
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <Link href="/admin/dashboard" className="inline-flex items-center space-x-2 text-gray-600 hover:text-blue-600 mb-6"><ArrowLeft className="h-4 w-4" /><span>Back to Dashboard</span></Link>
        <div className="flex items-center justify-between gap-4 mb-8">
          <div>
            <h1 className="text-3xl font-bold text-charcoal">{cfg.title}</h1>
            <p className="text-gray-600 mt-1">Manage {cfg.title.toLowerCase()}. Published items appear on the live site after revalidation.</p>
          </div>
          <button onClick={startNew} className="inline-flex items-center gap-2 bg-blue-600 text-white px-5 py-3 rounded-lg hover:bg-blue-700 font-medium"><Plus className="h-4 w-4" /> New</button>
        </div>

        {error && <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg text-red-800 text-sm">{error}</div>}

        {form && (
          <div className="mb-8 border border-gray-200 rounded-lg p-6 bg-soft-white">
            <h2 className="text-xl font-semibold text-charcoal mb-4">{editing ? 'Edit item' : 'New item'}</h2>
            <div className="grid gap-4 md:grid-cols-2">
              {cfg.fields.map((field) => (
                <div key={field.key} className={field.type === 'textarea' || field.type === 'list' ? 'md:col-span-2' : ''}>
                  <label className="block text-sm font-medium text-gray-700 mb-2">{field.label}{field.required ? ' *' : ''}</label>
                  {field.type === 'textarea' ? (
                    <textarea value={form[field.key] ?? ''} onChange={e => setForm({ ...form, [field.key]: e.target.value })} rows={field.key === 'body' || field.key === 'description' || field.key === 'requirements' ? 12 : 4} className="w-full px-4 py-3 border border-gray-300 rounded-lg" placeholder={field.placeholder} />
                  ) : field.type === 'select' ? (
                    <select value={form[field.key] ?? ''} onChange={e => setForm({ ...form, [field.key]: e.target.value })} className="w-full px-4 py-3 border border-gray-300 rounded-lg">
                      {(field.options || []).map(o => <option key={o} value={o}>{o}</option>)}
                    </select>
                  ) : field.type === 'checkbox' ? (
                    <label className="inline-flex items-center gap-2 text-sm text-gray-700"><input type="checkbox" checked={!!form[field.key]} onChange={e => setForm({ ...form, [field.key]: e.target.checked })} /> <span>{field.label}</span></label>
                  ) : field.type === 'list' ? (
                    <textarea value={form[field.key] ?? ''} onChange={e => setForm({ ...form, [field.key]: e.target.value })} rows={4} className="w-full px-4 py-3 border border-gray-300 rounded-lg" placeholder="One item per line" />
                  ) : (
                    <input type={field.type === 'number' ? 'number' : 'text'} value={form[field.key] ?? ''} onChange={e => setForm({ ...form, [field.key]: e.target.value })} className="w-full px-4 py-3 border border-gray-300 rounded-lg" placeholder={field.placeholder} />
                  )}
                </div>
              ))}
            </div>
            <div className="mt-5 flex gap-3">
              <button onClick={save} disabled={saving} className="inline-flex items-center gap-2 bg-blue-600 text-white px-5 py-3 rounded-lg hover:bg-blue-700 disabled:opacity-50"><Save className="h-4 w-4" /> {saving ? 'Saving...' : 'Save'}</button>
              <button onClick={() => { setForm(null); setEditing(null); }} className="px-5 py-3 border border-gray-300 rounded-lg hover:bg-gray-50">Cancel</button>
            </div>
          </div>
        )}

        <div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase">Item</th>
                  <th className="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                  <th className="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase">Updated</th>
                  <th className="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {items.map((item) => (
                  <tr key={item.id}>
                    <td className="px-5 py-4">
                      <div className="font-medium text-charcoal">{item.title || item.name || item.question || item.slug || item.id}</div>
                      <div className="text-xs text-gray-500 mt-1">{item.slug ? `/${key === 'careers' ? 'careers' : key === 'services' ? 'services' : key}/${item.slug}` : item.role || item.type || item.category || ''}</div>
                    </td>
                    <td className="px-5 py-4 text-sm text-gray-600">{item.status || '—'}</td>
                    <td className="px-5 py-4 text-sm text-gray-600">{item.updatedAt ? new Date(item.updatedAt).toLocaleString() : '—'}</td>
                    <td className="px-5 py-4">
                      <div className="flex gap-2">
                        <button onClick={() => startEdit(item)} className="px-3 py-1.5 border border-gray-300 rounded hover:bg-gray-50 text-sm">Edit</button>
                        <button onClick={() => remove(item)} className="px-3 py-1.5 border border-red-300 text-red-700 rounded hover:bg-red-50 text-sm inline-flex items-center gap-1"><Trash2 className="h-3.5 w-3.5" />Delete</button>
                      </div>
                    </td>
                  </tr>
                ))}
                {items.length === 0 && <tr><td colSpan={4} className="px-5 py-12 text-center text-gray-500">No items yet.</td></tr>}
              </tbody>
            </table>
          </div>
        </div>
      </main>
    </div>
  );
}

export default function GenericCmsAdminPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-white flex items-center justify-center"><Loader2 className="h-8 w-8 animate-spin text-blue-600" /></div>}>
      <GenericCmsAdminPageInner />
    </Suspense>
  );
}
