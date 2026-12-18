'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Loader2 } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { cmsAdminApi } from '@/lib/api';
import { hasPermission, isStaffRole } from '@/lib/permissions';

export default function EnquiriesAdminPage() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const allowed = hasPermission(user?.role, 'enquiries.manage');
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => { if (!authLoading && (!user || !isStaffRole(user.role))) router.push('/auth/login'); }, [authLoading, user, router]);
  const load = async () => { setLoading(true); try { const r = await cmsAdminApi.listEnquiries(); setItems(r.items || []); } catch(e:any){ setError(e.message); } finally { setLoading(false); } };
  useEffect(() => { if (user && allowed) load(); }, [user, allowed]);
  const update = async (id: string, body: any) => { await cmsAdminApi.updateEnquiry(id, body); load(); };
  const remove = async (id: string) => { if (!confirm('Delete this enquiry?')) return; await cmsAdminApi.deleteEnquiry(id); load(); };

  if (authLoading || loading) return <div className="min-h-screen bg-white flex items-center justify-center"><Loader2 className="h-8 w-8 animate-spin text-blue-600" /></div>;
  if (!user || !allowed) return null;

  return (
    <div className="min-h-screen bg-white">
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <Link href="/admin/dashboard" className="inline-flex items-center space-x-2 text-gray-600 hover:text-blue-600 mb-6"><ArrowLeft className="h-4 w-4" /><span>Back to Dashboard</span></Link>
        <h1 className="text-3xl font-bold text-charcoal mb-2">Enquiries</h1>
        <p className="text-gray-600 mb-8">Contact form submissions. Only support/admin can view this page.</p>
        {error && <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg text-red-800 text-sm">{error}</div>}
        <div className="space-y-4">
          {items.map((e) => (
            <div key={e.id} className="border border-gray-200 rounded-lg p-5 bg-white">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <p className="font-semibold text-charcoal">{e.subject}</p>
                  <p className="text-sm text-gray-600">{e.name} · {e.email}{e.phone ? ` · ${e.phone}` : ''}</p>
                  <p className="text-xs text-gray-400 mt-1">{e.createdAt ? new Date(e.createdAt).toLocaleString() : ''}</p>
                </div>
                <div className="flex items-center gap-2">
                  <select value={e.status} onChange={ev=>update(e.id,{status:ev.target.value})} className="px-3 py-2 border border-gray-300 rounded text-sm">
                    <option value="new">new</option><option value="in-progress">in-progress</option><option value="closed">closed</option>
                  </select>
                  <button onClick={()=>remove(e.id)} className="px-3 py-2 border border-red-300 text-red-700 rounded text-sm">Delete</button>
                </div>
              </div>
              <p className="mt-4 text-sm text-gray-700 whitespace-pre-wrap">{e.message}</p>
              <div className="mt-4">
                <label className="block text-xs font-medium text-gray-500 mb-1">Notes</label>
                <textarea defaultValue={e.notes || ''} onBlur={ev => { if (ev.target.value !== (e.notes||'')) update(e.id,{notes:ev.target.value}); }} className="w-full px-3 py-2 border border-gray-300 rounded text-sm" rows={2} />
              </div>
            </div>
          ))}
          {items.length === 0 && <div className="text-gray-500">No enquiries yet.</div>}
        </div>
      </main>
    </div>
  );
}
