'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Loader2 } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { staffApi } from '@/lib/api';

export default function StaffAdminPage() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [form, setForm] = useState({ name:'', email:'', role:'editor' });
  const [tempPassword, setTempPassword] = useState('');

  useEffect(() => { if (!authLoading && (!user || user.role !== 'admin')) router.push('/auth/login'); }, [authLoading, user, router]);
  const load = async () => { setLoading(true); try { const r = await staffApi.list(); setItems(r.staff || []); } catch(e:any){ setError(e.message); } finally { setLoading(false); } };
  useEffect(() => { if (user?.role === 'admin') load(); }, [user]);

  const create = async (e: React.FormEvent) => {
    e.preventDefault(); setError(''); setTempPassword('');
    try { const r = await staffApi.create(form); setTempPassword(r.temporaryPassword); setForm({ name:'', email:'', role:'editor' }); await load(); }
    catch(e:any){ setError(e.message || 'Failed to create staff account'); }
  };
  const update = async (id: string, body: any) => { try { await staffApi.update(id, body); await load(); } catch(e:any){ setError(e.message); } };

  if (authLoading || loading) return <div className="min-h-screen bg-white flex items-center justify-center"><Loader2 className="h-8 w-8 animate-spin text-blue-600" /></div>;
  if (!user || user.role !== 'admin') return null;

  return (
    <div className="min-h-screen bg-white">
      <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <Link href="/admin/dashboard" className="inline-flex items-center space-x-2 text-gray-600 hover:text-blue-600 mb-6"><ArrowLeft className="h-4 w-4" /><span>Back to Dashboard</span></Link>
        <h1 className="text-3xl font-bold text-charcoal mb-2">Staff & Roles</h1>
        <p className="text-gray-600 mb-8">Create staff accounts and assign roles. Admin has full access. Editor: content/media. HR: careers/applications. Support: enquiries.</p>
        {error && <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg text-red-800 text-sm">{error}</div>}
        {tempPassword && <div className="mb-6 p-4 bg-green-50 border border-green-200 rounded-lg text-green-800 text-sm">Staff account created. Temporary password (show once): <span className="font-mono font-semibold">{tempPassword}</span></div>}

        <form onSubmit={create} className="border border-gray-200 rounded-lg p-6 bg-soft-white mb-8 grid gap-4 md:grid-cols-4">
          <div><label className="block text-sm font-medium text-gray-700 mb-2">Name</label><input value={form.name} onChange={e=>setForm({...form,name:e.target.value})} className="w-full px-4 py-3 border border-gray-300 rounded-lg" required /></div>
          <div><label className="block text-sm font-medium text-gray-700 mb-2">Email</label><input type="email" value={form.email} onChange={e=>setForm({...form,email:e.target.value})} className="w-full px-4 py-3 border border-gray-300 rounded-lg" required /></div>
          <div><label className="block text-sm font-medium text-gray-700 mb-2">Role</label><select value={form.role} onChange={e=>setForm({...form,role:e.target.value})} className="w-full px-4 py-3 border border-gray-300 rounded-lg"><option value="editor">Editor</option><option value="hr">HR</option><option value="support">Support</option><option value="admin">Admin</option></select></div>
          <div className="flex items-end"><button type="submit" className="w-full px-4 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700">Create staff account</button></div>
        </form>

        <div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
          <table className="w-full"><thead className="bg-gray-50"><tr><th className="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase">Name</th><th className="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase">Email</th><th className="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase">Role</th><th className="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th><th className="px-5 py-3 text-left text-xs font-medium text-gray-500 uppercase">Actions</th></tr></thead>
          <tbody className="divide-y divide-gray-200">
            {items.map((s) => (
              <tr key={s.id}>
                <td className="px-5 py-4 text-sm text-charcoal">{s.name}</td>
                <td className="px-5 py-4 text-sm text-gray-600">{s.email}</td>
                <td className="px-5 py-4 text-sm"><select value={s.role} onChange={e=>update(s.id,{role:e.target.value})} className="px-3 py-2 border border-gray-300 rounded"><option value="admin">admin</option><option value="editor">editor</option><option value="hr">hr</option><option value="support">support</option></select></td>
                <td className="px-5 py-4 text-sm">{s.disabled ? 'Disabled' : 'Active'}</td>
                <td className="px-5 py-4 text-sm"><button onClick={()=>update(s.id,{disabled:!s.disabled})} className="px-3 py-1.5 border border-gray-300 rounded hover:bg-gray-50">{s.disabled ? 'Activate' : 'Deactivate'}</button></td>
              </tr>
            ))}
          </tbody></table>
        </div>
      </main>
    </div>
  );
}
