'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Loader2, Download } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { cmsAdminApi } from '@/lib/api';
import { hasPermission, isStaffRole } from '@/lib/permissions';

export default function ApplicationsAdminPage() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const allowed = hasPermission(user?.role, 'careers.manage');
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => { if (!authLoading && (!user || !isStaffRole(user.role))) router.push('/auth/login'); }, [authLoading, user, router]);
  const load = async () => { setLoading(true); try { const r = await cmsAdminApi.listApplications(); setItems(r.items || []); } catch(e:any){ setError(e.message); } finally { setLoading(false); } };
  useEffect(() => { if (user && allowed) load(); }, [user, allowed]);
  const update = async (id: string, body: any) => { await cmsAdminApi.updateApplication(id, body); load(); };
  const remove = async (id: string) => { if (!confirm('Delete this application? This removes the applicant data.')) return; await cmsAdminApi.deleteApplication(id); load(); };

  const exportCsv = () => {
    const header = ['Date','Job','Name','Email','Phone','Status','Resume URL','Cover Note'];
    const rows = items.map(a => [a.createdAt||'', a.jobTitle||'', a.name||'', a.email||'', a.phone||'', a.status||'', a.resumeUrl||'', (a.coverNote||'').replace(/\n/g,' ')]);
    const csv = [header, ...rows].map(r => r.map(v => `"${String(v).replace(/"/g,'""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = 'applications.csv'; a.click(); URL.revokeObjectURL(url);
  };

  if (authLoading || loading) return <div className="min-h-screen bg-white flex items-center justify-center"><Loader2 className="h-8 w-8 animate-spin text-blue-600" /></div>;
  if (!user || !allowed) return null;

  return (
    <div className="min-h-screen bg-white">
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <Link href="/admin/dashboard" className="inline-flex items-center space-x-2 text-gray-600 hover:text-blue-600 mb-6"><ArrowLeft className="h-4 w-4" /><span>Back to Dashboard</span></Link>
        <div className="flex items-center justify-between gap-4 mb-8">
          <div><h1 className="text-3xl font-bold text-charcoal mb-2">Applications</h1><p className="text-gray-600">Job and talent pool applications. Private to HR/admin.</p></div>
          <button onClick={exportCsv} className="inline-flex items-center gap-2 px-4 py-3 border border-gray-300 rounded-lg hover:bg-gray-50"><Download className="h-4 w-4" />Export CSV</button>
        </div>
        {error && <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg text-red-800 text-sm">{error}</div>}
        <div className="space-y-4">
          {items.map((a) => (
            <div key={a.id} className="border border-gray-200 rounded-lg p-5 bg-white">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <p className="font-semibold text-charcoal">{a.name} <span className="font-normal text-gray-500">· {a.jobTitle || 'Application'}</span></p>
                  <p className="text-sm text-gray-600">{a.email}{a.phone ? ` · ${a.phone}` : ''}</p>
                  <p className="text-xs text-gray-400 mt-1">{a.createdAt ? new Date(a.createdAt).toLocaleString() : ''}</p>
                  {a.resumeUrl && <a href={a.resumeUrl} target="_blank" rel="noopener noreferrer" className="text-sm text-blue-600 hover:underline mt-2 inline-block">Resume link</a>}
                </div>
                <div className="flex items-center gap-2">
                  <select value={a.status} onChange={ev=>update(a.id,{status:ev.target.value})} className="px-3 py-2 border border-gray-300 rounded text-sm">
                    <option value="new">new</option><option value="reviewing">reviewing</option><option value="shortlisted">shortlisted</option><option value="rejected">rejected</option><option value="hired">hired</option>
                  </select>
                  <button onClick={()=>remove(a.id)} className="px-3 py-2 border border-red-300 text-red-700 rounded text-sm">Delete</button>
                </div>
              </div>
              {a.coverNote && <p className="mt-4 text-sm text-gray-700 whitespace-pre-wrap">{a.coverNote}</p>}
              <div className="mt-4">
                <label className="block text-xs font-medium text-gray-500 mb-1">Notes</label>
                <textarea defaultValue={a.notes || ''} onBlur={ev => { if (ev.target.value !== (a.notes||'')) update(a.id,{notes:ev.target.value}); }} className="w-full px-3 py-2 border border-gray-300 rounded text-sm" rows={2} />
              </div>
            </div>
          ))}
          {items.length === 0 && <div className="text-gray-500">No applications yet.</div>}
        </div>
      </main>
    </div>
  );
}
