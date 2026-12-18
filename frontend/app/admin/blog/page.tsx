'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { FileText, Plus, Search, Loader2, ArrowLeft } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { adminApi } from '@/lib/api';
import { hasPermission } from '@/lib/permissions';

const STATUS_STYLES: Record<string, string> = {
  draft: 'bg-gray-100 text-gray-700',
  scheduled: 'bg-yellow-100 text-yellow-800',
  published: 'bg-green-100 text-green-800',
};

function fmtDate(value?: string | null) {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString();
}

export default function AdminBlogPage() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const canManage = hasPermission(user?.role, 'blog.manage');
  const [posts, setPosts] = useState<any[]>([]);
  const [counts, setCounts] = useState<any>({ all: 0, draft: 0, scheduled: 0, published: 0 });
  const [status, setStatus] = useState('');
  const [q, setQ] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    if (!authLoading && (!user || !canManage)) router.push('/auth/login');
  }, [user, canManage, authLoading, router]);

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await adminApi.getBlogPosts({ status: status || undefined, q: q || undefined });
      setPosts(res.posts || []);
      setCounts(res.counts || { all: 0, draft: 0, scheduled: 0, published: 0 });
    } catch (e: any) {
      setError(e.message || 'Failed to load posts');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user && canManage) load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, canManage, status]);

  const act = async (id: string, action: 'publish' | 'unpublish' | 'delete') => {
    if (action === 'delete' && !confirm('Delete this post? This cannot be undone.')) return;
    setBusyId(id);
    setError('');
    try {
      if (action === 'publish') await adminApi.publishBlogPost(id);
      if (action === 'unpublish') await adminApi.unpublishBlogPost(id);
      if (action === 'delete') await adminApi.deleteBlogPost(id);
      await load();
    } catch (e: any) {
      setError(e.message || 'Action failed');
    } finally {
      setBusyId(null);
    }
  };

  if (authLoading || loading) {
    return <div className="min-h-screen bg-white flex items-center justify-center"><Loader2 className="h-8 w-8 animate-spin text-blue-600" /></div>;
  }
  if (!user || !canManage) return null;

  const tabs = [
    { key: '', label: `All (${counts.all || 0})` },
    { key: 'draft', label: `Drafts (${counts.draft || 0})` },
    { key: 'scheduled', label: `Scheduled (${counts.scheduled || 0})` },
    { key: 'published', label: `Published (${counts.published || 0})` },
  ];

  return (
    <div className="min-h-screen bg-white">
      <header className="bg-charcoal text-white py-4">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center space-x-2">
            <FileText className="h-8 w-8 text-blue-400" />
            <span className="text-xl font-bold">EV Academy Admin</span>
          </div>
          <Link href="/admin/dashboard" className="text-sm text-gray-300 hover:text-white">Dashboard</Link>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <Link href="/admin/dashboard" className="inline-flex items-center space-x-2 text-gray-600 hover:text-blue-600 mb-6">
          <ArrowLeft className="h-4 w-4" /><span>Back to Dashboard</span>
        </Link>

        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-charcoal">Blog</h1>
            <p className="text-gray-600 mt-1">Write, schedule, and publish blog posts.</p>
          </div>
          <Link href="/admin/blog/new" className="inline-flex items-center justify-center gap-2 bg-blue-600 text-white px-5 py-3 rounded-lg hover:bg-blue-700 font-medium">
            <Plus className="h-4 w-4" /> New post
          </Link>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          {[
            { label: 'Drafts', value: counts.draft || 0 },
            { label: 'Scheduled', value: counts.scheduled || 0 },
            { label: 'Published', value: counts.published || 0 },
            { label: 'Total', value: counts.all || 0 },
          ].map((c) => (
            <div key={c.label} className="bg-soft-white border border-gray-200 rounded-lg p-5">
              <div className="text-sm text-gray-500">{c.label}</div>
              <div className="text-2xl font-bold text-charcoal mt-1">{c.value}</div>
            </div>
          ))}
        </div>

        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between mb-6">
          <div className="flex flex-wrap gap-2">
            {tabs.map((t) => (
              <button key={t.key} onClick={() => setStatus(t.key)} className={`px-4 py-2 rounded-lg text-sm font-medium border ${status === t.key ? 'bg-blue-600 text-white border-blue-600' : 'bg-white text-gray-700 border-gray-200 hover:bg-gray-50'}`}>
                {t.label}
              </button>
            ))}
          </div>
          <form onSubmit={(e) => { e.preventDefault(); load(); }} className="flex gap-2">
            <label className="sr-only" htmlFor="blog-search">Search posts</label>
            <div className="relative">
              <Search className="h-4 w-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input id="blog-search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by title" className="pl-9 pr-3 py-2 border border-gray-300 rounded-lg w-full sm:w-72" />
            </div>
            <button type="submit" className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50">Search</button>
          </form>
        </div>

        {error && <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg text-red-800 text-sm">{error}</div>}

        <div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase">Title</th>
                  <th className="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                  <th className="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase">Scheduled / Published</th>
                  <th className="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase">Updated</th>
                  <th className="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {posts.map((post) => (
                  <tr key={post.id}>
                    <td className="px-5 py-4">
                      <div className="font-medium text-charcoal">{post.title}</div>
                      <div className="text-xs text-gray-500 mt-1">/blog/{post.slug}</div>
                    </td>
                    <td className="px-5 py-4">
                      <span className={`inline-flex px-2.5 py-1 rounded-full text-xs font-medium ${STATUS_STYLES[post.status] || 'bg-gray-100 text-gray-700'}`}>
                        {post.status}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-sm text-gray-600">
                      {post.status === 'scheduled' ? fmtDate(post.publishAt) : fmtDate(post.publishedAt)}
                      {post.status === 'scheduled' && post.publishAt && <div className="text-xs text-gray-400 mt-1">Local time</div>}
                    </td>
                    <td className="px-5 py-4 text-sm text-gray-600">{fmtDate(post.updatedAt)}</td>
                    <td className="px-5 py-4">
                      <div className="flex flex-wrap gap-2 text-sm">
                        <Link href={`/admin/blog/${post.id}/edit`} className="px-3 py-1.5 border border-gray-300 rounded hover:bg-gray-50">Edit</Link>
                        {post.isPublic && <Link href={`/blog/${post.slug}`} target="_blank" className="px-3 py-1.5 border border-gray-300 rounded hover:bg-gray-50">View live</Link>}
                        {post.status !== 'published' && <button disabled={busyId === post.id} onClick={() => act(post.id, 'publish')} className="px-3 py-1.5 border border-green-300 text-green-700 rounded hover:bg-green-50 disabled:opacity-50">Publish now</button>}
                        {post.status !== 'draft' && <button disabled={busyId === post.id} onClick={() => act(post.id, 'unpublish')} className="px-3 py-1.5 border border-yellow-300 text-yellow-800 rounded hover:bg-yellow-50 disabled:opacity-50">Unpublish</button>}
                        <button disabled={busyId === post.id} onClick={() => act(post.id, 'delete')} className="px-3 py-1.5 border border-red-300 text-red-700 rounded hover:bg-red-50 disabled:opacity-50">Delete</button>
                      </div>
                    </td>
                  </tr>
                ))}
                {posts.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-5 py-12 text-center text-gray-500">
                      No posts found. <Link href="/admin/blog/new" className="text-blue-600 hover:underline">Create the first post</Link>.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </main>
    </div>
  );
}
