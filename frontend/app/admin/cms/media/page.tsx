'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Loader2, Upload, Copy, Trash2 } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { mediaApi } from '@/lib/api';
import { hasPermission, isStaffRole } from '@/lib/permissions';

export default function MediaAdminPage() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const allowed = hasPermission(user?.role, 'media.manage');
  const [items, setItems] = useState<any[]>([]);
  const [config, setConfig] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [url, setUrl] = useState('');
  const [alt, setAlt] = useState('');
  const [q, setQ] = useState('');

  useEffect(() => { if (!authLoading && (!user || !isStaffRole(user.role))) router.push('/auth/login'); }, [authLoading, user, router]);
  useEffect(() => { if (!authLoading && user && !allowed) router.push('/admin/dashboard'); }, [authLoading, user, allowed, router]);

  const load = async () => {
    setLoading(true);
    try {
      const [c, l] = await Promise.all([mediaApi.config(), mediaApi.list(q ? { q } : undefined)]);
      setConfig(c); setItems(l.items || []);
    } catch (e:any) { setError(e.message || 'Failed to load media'); }
    finally { setLoading(false); }
  };
  useEffect(() => { if (user && allowed) load(); }, [user, allowed]);

  const uploadFile = async (file: File) => {
    setBusy(true); setError('');
    try {
      if (!config?.configured) { setError('Cloudinary is not configured. Paste an https image URL instead.'); return; }
      const kind = file.type.startsWith('image/') ? 'image' : file.type.startsWith('video/') ? 'video' : 'document';
      const max = kind === 'video' ? 50 * 1024 * 1024 : 5 * 1024 * 1024;
      if (file.size > max) { setError(`File too large. Max ${max/1024/1024} MB.`); return; }
      if (file.type === 'image/svg+xml') { setError('SVG files are not allowed.'); return; }
      const sign = await mediaApi.sign({ resourceType: kind === 'video' ? 'video' : kind === 'document' ? 'raw' : 'image' });
      const fd = new FormData();
      fd.append('file', file);
      fd.append('api_key', sign.apiKey);
      fd.append('timestamp', String(sign.timestamp));
      fd.append('folder', sign.folder);
      fd.append('signature', sign.signature);
      const endpoint = `https://api.cloudinary.com/v1_1/${sign.cloudName}/${sign.resourceType}/upload`;
      const up = await fetch(endpoint, { method: 'POST', body: fd });
      const json = await up.json();
      if (!up.ok) throw new Error(json?.error?.message || 'Upload failed');
      await mediaApi.create({ url: json.secure_url, publicId: json.public_id, kind, mime: file.type, size: file.size, width: json.width, height: json.height, originalName: file.name, alt });
      setAlt('');
      await load();
    } catch (e:any) { setError(e.message || 'Upload failed'); }
    finally { setBusy(false); }
  };

  const addByUrl = async () => {
    if (!url.trim()) return;
    setBusy(true); setError('');
    try { await mediaApi.create({ url: url.trim(), alt, originalName: url.trim().split('/').pop() || '' }); setUrl(''); setAlt(''); await load(); }
    catch (e:any) { setError(e.message || 'Failed to add URL'); }
    finally { setBusy(false); }
  };

  const remove = async (id: string) => {
    if (!confirm('Delete this media asset? If it is used on the site, the link may break.')) return;
    await mediaApi.remove(id);
    await load();
  };

  const saveAlt = async (id: string, nextAlt: string) => {
    await mediaApi.update(id, { alt: nextAlt });
    await load();
  };

  if (authLoading || loading) return <div className="min-h-screen bg-white flex items-center justify-center"><Loader2 className="h-8 w-8 animate-spin text-blue-600" /></div>;
  if (!user || !allowed) return null;

  return (
    <div className="min-h-screen bg-white">
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <Link href="/admin/dashboard" className="inline-flex items-center space-x-2 text-gray-600 hover:text-blue-600 mb-6"><ArrowLeft className="h-4 w-4" /><span>Back to Dashboard</span></Link>
        <h1 className="text-3xl font-bold text-charcoal mb-2">Media Library</h1>
        <p className="text-gray-600 mb-8">Upload images/videos/PDFs or paste an https URL. Use the copied URL in CMS fields.</p>
        {error && <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg text-red-800 text-sm">{error}</div>}

        <div className="grid gap-6 lg:grid-cols-2 mb-8">
          <div className="border border-gray-200 rounded-lg p-6 bg-soft-white">
            <h2 className="text-lg font-semibold text-charcoal mb-4">Upload file</h2>
            {!config?.configured && <p className="text-sm text-amber-800 bg-amber-50 border border-amber-200 rounded p-3 mb-4">Cloudinary is not configured. Add CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY and CLOUDINARY_API_SECRET. You can still paste an https URL below.</p>}
            <input type="file" accept="image/jpeg,image/png,image/webp,video/mp4,video/webm,application/pdf" onChange={e => { const f = e.target.files?.[0]; if (f) uploadFile(f); e.currentTarget.value=''; }} className="block w-full text-sm" disabled={busy} />
            <p className="mt-2 text-xs text-gray-500">Images: jpg/png/webp up to 5 MB. Videos: mp4/webm up to 50 MB. PDFs up to 5 MB. SVG not allowed.</p>
            <div className="mt-4">
              <label className="block text-sm font-medium text-gray-700 mb-2">Alt text (for images)</label>
              <input value={alt} onChange={e=>setAlt(e.target.value)} className="w-full px-4 py-3 border border-gray-300 rounded-lg" placeholder="Describe the image" />
            </div>
          </div>
          <div className="border border-gray-200 rounded-lg p-6 bg-soft-white">
            <h2 className="text-lg font-semibold text-charcoal mb-4">Add by URL</h2>
            <label className="block text-sm font-medium text-gray-700 mb-2">https URL</label>
            <input value={url} onChange={e=>setUrl(e.target.value)} className="w-full px-4 py-3 border border-gray-300 rounded-lg" placeholder="https://..." />
            <button onClick={addByUrl} disabled={busy || !url.trim()} className="mt-4 inline-flex items-center gap-2 px-4 py-3 bg-blue-600 text-white rounded-lg disabled:opacity-50"><Upload className="h-4 w-4" />Add URL</button>
          </div>
        </div>

        <div className="flex gap-3 mb-6">
          <input value={q} onChange={e=>setQ(e.target.value)} placeholder="Search media" className="px-4 py-3 border border-gray-300 rounded-lg w-full max-w-md" />
          <button onClick={load} className="px-4 py-3 border border-gray-300 rounded-lg hover:bg-gray-50">Search</button>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => (
            <div key={item.id} className="border border-gray-200 rounded-lg overflow-hidden bg-white">
              <div className="aspect-[16/10] bg-gray-100 flex items-center justify-center overflow-hidden">
                {item.kind === 'image' ? <img src={item.url} alt={item.alt || item.originalName || 'Media'} className="w-full h-full object-cover" /> : <div className="text-sm text-gray-500 p-4 break-all">{item.kind.toUpperCase()}<br/>{item.originalName || item.url}</div>}
              </div>
              <div className="p-4 space-y-3">
                <p className="text-xs text-gray-500 break-all">{item.url}</p>
                <input defaultValue={item.alt || ''} onBlur={e => { if (e.target.value !== (item.alt||'')) saveAlt(item.id, e.target.value); }} className="w-full px-3 py-2 border border-gray-300 rounded text-sm" placeholder="Alt text" />
                <div className="flex gap-2">
                  <button onClick={() => navigator.clipboard.writeText(item.url)} className="px-3 py-2 border border-gray-300 rounded text-sm hover:bg-gray-50 inline-flex items-center gap-1"><Copy className="h-3.5 w-3.5" />Copy URL</button>
                  <button onClick={() => remove(item.id)} className="px-3 py-2 border border-red-300 text-red-700 rounded text-sm hover:bg-red-50 inline-flex items-center gap-1"><Trash2 className="h-3.5 w-3.5" />Delete</button>
                </div>
              </div>
            </div>
          ))}
          {items.length === 0 && <div className="text-gray-500">No media yet.</div>}
        </div>
      </main>
    </div>
  );
}
