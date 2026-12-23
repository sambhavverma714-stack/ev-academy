'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { CheckCircle2, XCircle, Loader2, RefreshCw, ExternalLink } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { ApiError } from '@/lib/api';

const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5050';

type Check = { area: string; href: string; status: 'ok' | 'error' | 'loading'; detail: string };

const checksDef: Array<{ area: string; href: string; path: string; pick: (d: any) => string }> = [
  { area: 'Overview / stats', href: '/admin/dashboard', path: '/api/admin/stats', pick: d => `${d.students} students, ${d.enrolments} enrolments` },
  { area: 'Students', href: '/admin/students', path: '/api/admin/students', pick: d => `${(d.students||[]).length} students` },
  { area: 'Courses & pricing', href: '/admin/courses', path: '/api/admin/courses', pick: d => `${(d.courses||[]).length} courses` },
  { area: 'Payments', href: '/admin/payments', path: '/api/admin/payments', pick: d => `${(d.payments||[]).length} payments` },
  { area: 'Certificates', href: '/admin/certificates', path: '/api/admin/certificates', pick: d => `${(d.certificates||[]).length} certificates` },
  { area: 'Lab slots / bookings', href: '/admin/dashboard', path: '/api/admin/slots', pick: d => `${(d.slots||[]).length} slots` },
  { area: 'Reviews (admin)', href: '/admin/dashboard', path: '/api/site/admin/reviews', pick: d => `${(d.reviews||[]).length} reviews` },
  { area: 'Messages / enquiries (site)', href: '/admin/cms/enquiries', path: '/api/site/admin/messages', pick: d => `${d.open ?? 0} open / ${(d.messages||[]).length} total` },
  { area: 'Announcements', href: '/admin/dashboard', path: '/api/site/admin/announcements', pick: d => `${(d.announcements||[]).length} announcements` },
  { area: 'Blog admin', href: '/admin/blog', path: '/api/admin/blog', pick: d => `${(d.posts||d.items||[]).length} posts` },
  { area: 'CMS settings', href: '/admin/cms/settings', path: '/api/admin/cms/settings', pick: d => d.settings ? `Loaded (${d.settings.companyName || 'settings'})` : 'Loaded' },
  { area: 'CMS pages', href: '/admin/cms/pages-content', path: '/api/admin/cms/pages', pick: d => `${(d.items||[]).length} pages` },
  { area: 'CMS services', href: '/admin/cms/services', path: '/api/admin/cms/services', pick: d => `${(d.items||[]).length} items` },
  { area: 'CMS FAQs', href: '/admin/cms/faqs', path: '/api/admin/cms/faqs', pick: d => `${(d.items||[]).length} items` },
  { area: 'CMS partners', href: '/admin/cms/partners', path: '/api/admin/cms/partners', pick: d => `${(d.items||[]).length} items` },
  { area: 'CMS testimonials', href: '/admin/cms/testimonials', path: '/api/admin/cms/testimonials', pick: d => `${(d.items||[]).length} items` },
  { area: 'CMS team', href: '/admin/cms/team', path: '/api/admin/cms/team', pick: d => `${(d.items||[]).length} items` },
  { area: 'CMS jobs/careers', href: '/admin/cms/careers', path: '/api/admin/cms/jobs', pick: d => `${(d.items||[]).length} items` },
  { area: 'Applications', href: '/admin/cms/applications', path: '/api/admin/cms/applications', pick: d => `${(d.items||[]).length} applications` },
  { area: 'CMS enquiries', href: '/admin/cms/enquiries', path: '/api/admin/cms/enquiries', pick: d => `${(d.items||[]).length} enquiries` },
  { area: 'Media', href: '/admin/cms/media', path: '/api/admin/media', pick: d => `${(d.items||d.media||[]).length} items` },
  { area: 'Staff & roles', href: '/admin/cms/staff', path: '/api/admin/staff', pick: d => `${(d.staff||d.users||d.items||[]).length} staff` },
  { area: 'Analytics overview', href: '/admin/analytics', path: '/api/admin/analytics/overview?days=30', pick: d => `Loaded (${d.range?.days || 30} days)` },
  { area: 'Analytics errors', href: '/admin/analytics', path: '/api/admin/analytics/errors', pick: d => `${(d.errors||[]).length} errors` },
  { area: 'Activity log', href: '/admin/cms/activity', path: '/api/admin/cms/audit', pick: d => `${(d.items||[]).length} entries` },
  { area: 'System status', href: '/admin/system', path: '/api/admin/system', pick: d => `DB ${d.db?.ok ? 'ok' : 'issue'}, backup ${d.backup?.lastBackup ? 'recorded' : 'missing'}` },
  { area: 'Email health', href: '/admin/email-health', path: '/api/admin/email-health', pick: d => d.configured ? `Configured (${d.provider})` : 'Not configured' },
];

export default function AdminChecklistPage() {
  const router = useRouter();
  const { user } = useAuth();
  const [rows, setRows] = useState<Check[]>(checksDef.map(c => ({ area: c.area, href: c.href, status: 'loading', detail: '' })));
  const [running, setRunning] = useState(false);

  async function run() {
    setRunning(true);
    const token = typeof window !== 'undefined' ? localStorage.getItem('auth_token') : null;
    const next: Check[] = [];
    for (const c of checksDef) {
      try {
        const res = await fetch(`${API}${c.path}`, { headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}) } });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          next.push({ area: c.area, href: c.href, status: 'error', detail: data.error || `HTTP ${res.status}` });
        } else {
          next.push({ area: c.area, href: c.href, status: 'ok', detail: c.pick(data) });
        }
      } catch (e: any) {
        next.push({ area: c.area, href: c.href, status: 'error', detail: e?.message || 'Failed' });
      }
      setRows([...next, ...checksDef.slice(next.length).map(x => ({ area: x.area, href: x.href, status: 'loading' as const, detail: '' }))]);
    }
    setRows(next);
    setRunning(false);
  }

  useEffect(() => {
    if (!user || user.role !== 'admin') { router.push('/auth/login'); return; }
    run();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, router]);

  if (!user || user.role !== 'admin') return null;
  const ok = rows.filter(r => r.status === 'ok').length;
  const bad = rows.filter(r => r.status === 'error').length;

  return (
    <div className="min-h-screen bg-white">
      <main className="pt-24 pb-16">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-start justify-between gap-4 mb-8">
            <div>
              <p className="text-sm text-gray-500"><Link href="/admin/dashboard" className="hover:underline">Admin</Link> / Checklist</p>
              <h1 className="text-3xl font-bold text-charcoal mt-2">Admin checklist</h1>
              <p className="text-gray-600 mt-2">Live reachability and record counts for every admin area. Checked with your current admin session.</p>
            </div>
            <button onClick={run} disabled={running} className="inline-flex items-center gap-2 px-4 py-2 border border-gray-300 rounded-lg text-sm hover:bg-gray-50 disabled:opacity-50"><RefreshCw className={`h-4 w-4 ${running ? 'animate-spin' : ''}`} />Run checks</button>
          </div>

          <div className="mb-6 flex gap-4 text-sm">
            <span className="px-3 py-1 rounded bg-green-100 text-green-800">OK: {ok}</span>
            <span className="px-3 py-1 rounded bg-red-100 text-red-800">Issues: {bad}</span>
            <span className="px-3 py-1 rounded bg-gray-100 text-gray-700">Total: {rows.length}</span>
          </div>

          <div className="bg-soft-white rounded-lg border border-gray-200 overflow-hidden">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Area</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Live detail</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Open</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {rows.map((r) => (
                  <tr key={r.area}>
                    <td className="px-4 py-3 text-sm text-charcoal">{r.area}</td>
                    <td className="px-4 py-3 text-sm">
                      {r.status === 'loading' ? <span className="inline-flex items-center gap-1 text-gray-500"><Loader2 className="h-4 w-4 animate-spin" />Checking</span>
                        : r.status === 'ok' ? <span className="inline-flex items-center gap-1 text-green-700"><CheckCircle2 className="h-4 w-4" />Reachable</span>
                        : <span className="inline-flex items-center gap-1 text-red-700"><XCircle className="h-4 w-4" />Error</span>}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-600">{r.detail}</td>
                    <td className="px-4 py-3 text-sm"><Link href={r.href} className="inline-flex items-center gap-1 text-blue-700 hover:underline">Open <ExternalLink className="h-3 w-3" /></Link></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </main>
    </div>
  );
}
