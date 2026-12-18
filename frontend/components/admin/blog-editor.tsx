'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Loader2, Save, Send, CalendarClock } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { adminApi } from '@/lib/api';
import { hasPermission } from '@/lib/permissions';
import { MarkdownPreview } from '@/components/blog/markdown';

function slugify(input: string) {
  return input.toLowerCase().trim().replace(/['"]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80).replace(/-+$/g, '');
}

function localInputValue(iso?: string | null) {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function toIsoFromLocal(local: string) {
  const d = new Date(local); // interpreted as local time
  if (Number.isNaN(d.getTime())) return null;
  return d.toISOString();
}

const empty = {
  title: '', slug: '', excerpt: '', content: '', coverImageUrl: '', coverImageAlt: '',
  tagsText: '', seoTitle: '', seoDescription: '', status: 'draft', publishAt: '', publishedAt: '',
};

export default function BlogEditor({ postId }: { postId?: string }) {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const canManage = hasPermission(user?.role, 'blog.manage');
  const isNew = !postId;
  const [form, setForm] = useState(empty);
  const [slugTouched, setSlugTouched] = useState(false);
  const [loading, setLoading] = useState(!isNew);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [success, setSuccess] = useState('');
  const [tab, setTab] = useState<'write' | 'preview'>('write');
  const [initial, setInitial] = useState('');
  const [scheduleLocal, setScheduleLocal] = useState('');

  useEffect(() => {
    if (!authLoading && (!user || !canManage)) router.push('/auth/login');
  }, [user, canManage, authLoading, router]);

  useEffect(() => {
    if (!postId || !user || !canManage) return;
    (async () => {
      setLoading(true);
      try {
        const res = await adminApi.getBlogPost(postId);
        const p = res.post;
        const next = {
          title: p.title || '', slug: p.slug || '', excerpt: p.excerpt || '', content: p.content || '',
          coverImageUrl: p.coverImageUrl || '', coverImageAlt: p.coverImageAlt || '',
          tagsText: (p.tags || []).join(', '), seoTitle: p.seoTitle || '', seoDescription: p.seoDescription || '',
          status: p.status || 'draft', publishAt: p.publishAt || '', publishedAt: p.publishedAt || '',
        };
        setForm(next);
        setSlugTouched(true);
        setScheduleLocal(localInputValue(p.publishAt));
        setInitial(JSON.stringify(next));
      } catch (e: any) {
        setError(e.message || 'Failed to load post');
      } finally {
        setLoading(false);
      }
    })();
  }, [postId, user, canManage]);

  useEffect(() => {
    if (isNew) setInitial(JSON.stringify(empty));
  }, [isNew]);

  const dirty = initial !== '' && JSON.stringify(form) !== initial;

  useEffect(() => {
    const handler = (e: BeforeUnloadEvent) => { if (dirty) { e.preventDefault(); e.returnValue = ''; } };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [dirty]);

  const payload = useMemo(() => ({
    title: form.title,
    slug: form.slug,
    excerpt: form.excerpt,
    content: form.content,
    coverImageUrl: form.coverImageUrl,
    coverImageAlt: form.coverImageAlt,
    tags: form.tagsText.split(',').map(s => s.trim()).filter(Boolean),
    seoTitle: form.seoTitle,
    seoDescription: form.seoDescription,
  }), [form]);

  const set = (k: string, v: string) => {
    setForm((f) => {
      const next = { ...f, [k]: v };
      if (k === 'title' && !slugTouched) next.slug = slugify(v);
      return next;
    });
    setSuccess('');
  };

  const saveDraft = async () => {
    setSaving(true); setError(''); setFieldErrors({}); setSuccess('');
    try {
      if (isNew) {
        const res = await adminApi.createBlogPost(payload);
        setSuccess('Draft saved.');
        router.replace(`/admin/blog/${res.post.id}/edit`);
      } else {
        const res = await adminApi.updateBlogPost(postId!, payload);
        const next = { ...form, status: res.post.status, publishAt: res.post.publishAt || '', publishedAt: res.post.publishedAt || '', slug: res.post.slug };
        setForm(next); setInitial(JSON.stringify(next));
        setSuccess('Draft saved.');
      }
    } catch (e: any) {
      setError(e.message || 'Save failed');
      if (e.message && typeof e.message === 'string') {/* keep */}
      // backend may return errors in data; our api throws ApiError with message only
    } finally { setSaving(false); }
  };

  const publishNow = async () => {
    setSaving(true); setError(''); setFieldErrors({}); setSuccess('');
    try {
      let id = postId;
      if (isNew) {
        const created = await adminApi.createBlogPost(payload);
        id = created.post.id;
      } else {
        await adminApi.updateBlogPost(postId!, payload);
      }
      const res = await adminApi.publishBlogPost(id!);
      setSuccess('Post published.');
      router.replace(`/admin/blog/${res.post.id}/edit`);
    } catch (e: any) { setError(e.message || 'Publish failed'); }
    finally { setSaving(false); }
  };

  const schedule = async () => {
    const iso = toIsoFromLocal(scheduleLocal);
    if (!iso) { setError('Please choose a valid schedule date and time.'); return; }
    if (new Date(iso) <= new Date()) { setError('Schedule time must be in the future.'); return; }
    setSaving(true); setError(''); setFieldErrors({}); setSuccess('');
    try {
      let id = postId;
      if (isNew) {
        const created = await adminApi.createBlogPost(payload);
        id = created.post.id;
      } else {
        await adminApi.updateBlogPost(postId!, payload);
      }
      const res = await adminApi.scheduleBlogPost(id!, iso);
      const next = { ...form, status: res.post.status, publishAt: res.post.publishAt || '', slug: res.post.slug };
      setForm(next); setInitial(JSON.stringify(next));
      setSuccess('Post scheduled.');
      router.replace(`/admin/blog/${res.post.id}/edit`);
    } catch (e: any) { setError(e.message || 'Schedule failed'); }
    finally { setSaving(false); }
  };

  if (authLoading || loading) {
    return <div className="min-h-screen bg-white flex items-center justify-center"><Loader2 className="h-8 w-8 animate-spin text-blue-600" /></div>;
  }
  if (!user || !canManage) return null;

  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'Local time';
  const scheduleIsoPreview = toIsoFromLocal(scheduleLocal);

  return (
    <div className="min-h-screen bg-white">
      <header className="bg-charcoal text-white py-4">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center space-x-2"><span className="text-xl font-bold">EV Academy Admin</span></div>
          <Link href="/admin/blog" className="text-sm text-gray-300 hover:text-white">Back to Blog</Link>
        </div>
      </header>
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <Link href="/admin/blog" className="inline-flex items-center space-x-2 text-gray-600 hover:text-blue-600 mb-6">
          <ArrowLeft className="h-4 w-4" /><span>Back to Blog</span>
        </Link>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-charcoal">{isNew ? 'New blog post' : 'Edit blog post'}</h1>
            <p className="text-gray-600 mt-1">{isNew ? 'Create a draft, then publish or schedule it.' : `Status: ${form.status}`}{dirty ? ' · Unsaved changes' : ''}</p>
          </div>
          {form.status === 'published' && form.slug && (
            <Link href={`/blog/${form.slug}`} target="_blank" className="text-blue-600 hover:underline text-sm">View live post</Link>
          )}
        </div>

        {error && <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg text-red-800 text-sm">{error}</div>}
        {success && <div className="mb-6 p-4 bg-green-50 border border-green-200 rounded-lg text-green-800 text-sm">{success}</div>}

        <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_340px]">
          <div className="space-y-6">
            <Field label="Title" htmlFor="title" error={fieldErrors.title} count={`${form.title.length}/120`}>
              <input id="title" value={form.title} onChange={(e) => set('title', e.target.value)} maxLength={120} className="w-full px-4 py-3 border border-gray-300 rounded-lg" placeholder="Post title" />
            </Field>
            <Field label="Slug" htmlFor="slug" error={fieldErrors.slug} hint="Lowercase letters, numbers, and hyphens.">
              <input id="slug" value={form.slug} onChange={(e) => { setSlugTouched(true); set('slug', slugify(e.target.value)); }} className="w-full px-4 py-3 border border-gray-300 rounded-lg font-mono text-sm" placeholder="post-slug" />
            </Field>
            <Field label="Excerpt" htmlFor="excerpt" error={fieldErrors.excerpt} count={`${form.excerpt.length}/300`}>
              <textarea id="excerpt" value={form.excerpt} onChange={(e) => set('excerpt', e.target.value)} maxLength={300} rows={3} className="w-full px-4 py-3 border border-gray-300 rounded-lg" placeholder="Short summary shown in the blog list and SEO description fallback." />
            </Field>

            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="block text-sm font-medium text-gray-700">Content (Markdown)</label>
                <div className="flex gap-2">
                  <button type="button" onClick={() => setTab('write')} className={`px-3 py-1.5 text-sm rounded border ${tab === 'write' ? 'bg-charcoal text-white border-charcoal' : 'border-gray-300'}`}>Write</button>
                  <button type="button" onClick={() => setTab('preview')} className={`px-3 py-1.5 text-sm rounded border ${tab === 'preview' ? 'bg-charcoal text-white border-charcoal' : 'border-gray-300'}`}>Preview</button>
                </div>
              </div>
              {tab === 'write' ? (
                <textarea id="content" aria-label="Post content in Markdown" value={form.content} onChange={(e) => set('content', e.target.value)} maxLength={50000} rows={18} className="w-full px-4 py-3 border border-gray-300 rounded-lg font-mono text-sm" placeholder="Write your post in Markdown..." />
              ) : (
                <div className="min-h-[24rem] border border-gray-300 rounded-lg p-5">
                  <MarkdownPreview content={form.content} />
                </div>
              )}
              <div className="mt-2 flex justify-between text-xs text-gray-500">
                <span>Supports headings, lists, links, bold, italic, quotes, and code.</span>
                <span>{form.content.length}/50000</span>
              </div>
            </div>

            <div className="space-y-4">
              <div className="grid gap-6 sm:grid-cols-2">
                <Field label="Cover image URL (https or /path)" htmlFor="coverImageUrl" error={fieldErrors.coverImageUrl} hint="Paste an https image URL or an internal path starting with /. Leave empty to use the generated cover.">
                  <input id="coverImageUrl" value={form.coverImageUrl} onChange={(e) => set('coverImageUrl', e.target.value)} className="w-full px-4 py-3 border border-gray-300 rounded-lg" placeholder="https://... or /blog/slug/opengraph-image" />
                </Field>
                <Field label="Cover image alt text" htmlFor="coverImageAlt" error={fieldErrors.coverImageAlt} hint="Required when a cover image is set. Leave empty to use the generated cover alt text.">
                  <input id="coverImageAlt" value={form.coverImageAlt} onChange={(e) => set('coverImageAlt', e.target.value)} className="w-full px-4 py-3 border border-gray-300 rounded-lg" placeholder="Describe the image" />
                </Field>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <button type="button" disabled className="px-4 py-2 border border-gray-300 rounded-lg text-sm text-gray-500 bg-gray-50 cursor-not-allowed" title="Upload cover will be wired to the media library in Phase 2.">Upload cover (media library coming in Phase 2)</button>
                {form.coverImageUrl && <button type="button" onClick={() => { set('coverImageUrl', ''); set('coverImageAlt', ''); }} className="px-4 py-2 border border-gray-300 rounded-lg text-sm hover:bg-gray-50">Remove cover image</button>}
              </div>
              <div>
                <p className="block text-sm font-medium text-gray-700 mb-2">Cover preview</p>
                <div className="relative aspect-[1200/630] w-full max-w-2xl overflow-hidden rounded-lg border border-gray-200 bg-gray-100">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={form.coverImageUrl || (form.slug ? `/blog/${encodeURIComponent(form.slug)}/opengraph-image` : '/blog/cover-preview/opengraph-image')}
                    alt={form.coverImageAlt || (form.title ? `Cover illustration for ${form.title}` : 'Blog cover preview')}
                    className="absolute inset-0 h-full w-full object-cover"
                    loading="lazy"
                  />
                </div>
                <p className="mt-2 text-xs text-gray-500">
                  {form.coverImageUrl ? 'Showing the uploaded cover image.' : 'No uploaded cover image. The generated branded cover will be used automatically.'}
                </p>
              </div>
            </div>

            <Field label="Tags" htmlFor="tags" hint="Comma-separated. Up to 8 tags.">
              <input id="tags" value={form.tagsText} onChange={(e) => set('tagsText', e.target.value)} className="w-full px-4 py-3 border border-gray-300 rounded-lg" placeholder="safety, battery, charging" />
            </Field>

            <div className="grid gap-6 sm:grid-cols-2">
              <Field label="SEO title (optional)" htmlFor="seoTitle" count={`${form.seoTitle.length}/70`}>
                <input id="seoTitle" value={form.seoTitle} onChange={(e) => set('seoTitle', e.target.value)} maxLength={70} className="w-full px-4 py-3 border border-gray-300 rounded-lg" placeholder="Defaults to post title" />
              </Field>
              <Field label="SEO description (optional)" htmlFor="seoDescription" count={`${form.seoDescription.length}/160`}>
                <input id="seoDescription" value={form.seoDescription} onChange={(e) => set('seoDescription', e.target.value)} maxLength={160} className="w-full px-4 py-3 border border-gray-300 rounded-lg" placeholder="Defaults to excerpt" />
              </Field>
            </div>
          </div>

          <div className="space-y-6">
            <div className="bg-soft-white border border-gray-200 rounded-lg p-6">
              <h2 className="text-lg font-semibold text-charcoal mb-4">Publishing</h2>
              <div className="space-y-3">
                <button type="button" disabled={saving} onClick={saveDraft} className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 border border-gray-300 rounded-lg hover:bg-white disabled:opacity-50">
                  <Save className="h-4 w-4" /> Save draft
                </button>
                <button type="button" disabled={saving} onClick={publishNow} className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50">
                  <Send className="h-4 w-4" /> Publish now
                </button>
              </div>
              <div className="mt-6 border-t border-gray-200 pt-5">
                <label htmlFor="publishAt" className="block text-sm font-medium text-gray-700 mb-2">Schedule</label>
                <input id="publishAt" type="datetime-local" value={scheduleLocal} onChange={(e) => setScheduleLocal(e.target.value)} className="w-full px-4 py-3 border border-gray-300 rounded-lg" />
                <p className="mt-2 text-xs text-gray-500">Your timezone: {tz}</p>
                {scheduleIsoPreview && <p className="mt-1 text-xs text-gray-500">UTC: {scheduleIsoPreview}</p>}
                <button type="button" disabled={saving} onClick={schedule} className="mt-3 w-full inline-flex items-center justify-center gap-2 px-4 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50">
                  <CalendarClock className="h-4 w-4" /> Schedule post
                </button>
                <p className="mt-2 text-xs text-gray-500">Scheduled posts go live automatically when the publish time passes.</p>
              </div>
              {form.publishedAt && <p className="mt-4 text-xs text-gray-500">First published: {new Date(form.publishedAt).toLocaleString()}</p>}
            </div>
            <div className="bg-white border border-gray-200 rounded-lg p-6 text-sm text-gray-600 space-y-2">
              <p><span className="font-medium text-charcoal">Status:</span> {form.status}</p>
              <p><span className="font-medium text-charcoal">Public URL:</span> {form.slug ? `/blog/${form.slug}` : '—'}</p>
              {form.publishAt && <p><span className="font-medium text-charcoal">Publish at:</span> {new Date(form.publishAt).toLocaleString()}</p>}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

function Field({ label, htmlFor, children, error, hint, count }: { label: string; htmlFor: string; children: React.ReactNode; error?: string; hint?: string; count?: string }) {
  return (
    <div>
      <div className="flex items-center justify-between mb-2">
        <label htmlFor={htmlFor} className="block text-sm font-medium text-gray-700">{label}</label>
        {count && <span className="text-xs text-gray-500">{count}</span>}
      </div>
      {children}
      {hint && !error && <p className="mt-2 text-xs text-gray-500">{hint}</p>}
      {error && <p className="mt-2 text-xs text-red-600">{error}</p>}
    </div>
  );
}
