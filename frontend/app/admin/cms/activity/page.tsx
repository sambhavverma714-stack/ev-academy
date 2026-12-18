'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Loader2 } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { cmsAdminApi } from '@/lib/api';

export default function ActivityAdminPage() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [collection, setCollection] = useState('');

  useEffect(() => { if (!authLoading && (!user || user.role !== 'admin')) router.push('/auth/login'); }, [authLoading, user, router]);
  const load = async () => { setLoading(true); try { const r = await cmsAdminApi.getAudit(collection || undefined); setItems(r.items || []); } catch(e:any){ setError(e.message); } finally { setLoading(false); } };
  useEffect(() => { if (user?.role === 'admin') load(); }, [user, collection]);

  if (authLoading || loading) return <div className="min-h-screen bg-white flex items-center justify-center"><Loader2 className="h-8 w-8 animate-spin text-blue-600" /></div>;
  if (!user || user.role !== 'admin') return null;

  return (
    <div className="min-h-screen bg-white">
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <Link href="/admin/dashboard" className="inline-flex items-center space-x-2 text-gray-600 hover:text-blue-600 mb-6"><ArrowLeft className="h-4 w-4" /><span>Back to Dashboard</span></Link>
        <h1 className="text-3xl font-bold text-charcoal mb-2">Activity Log</h1>
        <p className="text-gray-600 mb-6">Recent CMS changes. Passwords, tokens and applicant personal details are not logged.</p>
        {error && <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg text-red-800 text-sm">{error}</div>}
        <div className="mb-6"><label className="block text-sm font-medium text-gray-700 mb-2">Filter by collection</label><input value={collection} onChange={e=>setCollection(e.target.value)} placeholder="e.g. services, faqs, pages" className="px-4 py-3 border border-gray-300 rounded-lg w-full max-w-sm" /></div>
        <div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
          <table className="w-full"><thead className="bg-gray-50"><tr><th className="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase">When</th><th className="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase">Who</th><th className="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase">Action</th><th className="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase">Collection</th><th className="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase">Summary</th></tr></thead>
          <tbody className="divide-y divide-gray-200">
            {items.map((a) => (
              <tr key={a.id}>
                <td className="px-5 py-4 text-sm text-gray-600">{a.createdAt ? new Date(a.createdAt).toLocaleString() : ''}</td>
                <td className="px-5 py-4 text-sm text-gray-700">{a.actorName || a.actorId} <span className="text-gray-400">({a.actorRole})</span></td>
                <td className="px-5 py-4 text-sm text-gray-700">{a.action}</td>
                <td className="px-5 py-4 text-sm text-gray-700">{a.collection}</td>
                <td className="px-5 py-4 text-sm text-gray-700">{a.summary}</td>
              </tr>
            ))}
            {items.length === 0 && <tr><td colSpan={5} className="px-5 py-10 text-center text-gray-500">No activity yet.</td></tr>}
          </tbody></table>
        </div>
      </main>
    </div>
  );
}
