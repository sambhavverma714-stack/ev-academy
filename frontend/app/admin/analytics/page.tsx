'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Loader2, RefreshCw, AlertTriangle, BarChart3, Users, IndianRupee, Award, MessageSquare, Bug } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { apiRequest } from '@/lib/api';
import { isStaffRole } from '@/lib/permissions';

type AnyObj = Record<string, any>;

function fmtMoney(n: number) { return `₹${Number(n || 0).toLocaleString('en-IN')}`; }
function fmtDate(s: string) { try { return new Date(s).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' }); } catch { return s; } }

export default function AdminAnalyticsPage() {
  const router = useRouter();
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [overview, setOverview] = useState<AnyObj | null>(null);
  const [ga4, setGa4] = useState<AnyObj | null>(null);
  const [reports, setReports] = useState<any[]>([]);
  const [errors, setErrors] = useState<any[]>([]);
  const [feedback, setFeedback] = useState<any[]>([]);
  const [running, setRunning] = useState(false);

  const load = async () => {
    setLoading(true); setError('');
    try {
      const [o, g, r, e, f] = await Promise.all([
        apiRequest<any>('/api/admin/analytics/overview'),
        apiRequest<any>('/api/admin/analytics/ga4').catch(() => ({ configured: false })),
        apiRequest<any>('/api/admin/analytics/daily-reports').catch(() => ({ items: [] })),
        apiRequest<any>('/api/admin/analytics/errors').catch(() => ({ items: [] })),
        apiRequest<any>('/api/admin/analytics/feedback').catch(() => ({ items: [] })),
      ]);
      setOverview(o as AnyObj); setGa4(g as AnyObj); setReports((r as any).items || []); setErrors((e as any).items || []); setFeedback((f as any).items || []);
    } catch (err: any) {
      setError(err.message || 'Failed to load analytics');
    } finally { setLoading(false); }
  };

  useEffect(() => {
    if (!user || !isStaffRole(user.role)) { router.push('/auth/login'); return; }
    load();
  }, [user, router]);

  const runReport = async () => {
    setRunning(true);
    try { await apiRequest('/api/admin/analytics/daily-reports/run', { method: 'POST', body: JSON.stringify({}) }); await load(); }
    catch (err: any) { alert(err.message || 'Failed'); }
    finally { setRunning(false); }
  };

  const resolveError = async (id: string, resolved: boolean) => {
    await apiRequest(`/api/admin/analytics/errors/${id}`, { method: 'PATCH', body: JSON.stringify({ resolved }) });
    setErrors(items => items.map(i => i.id === id ? { ...i, resolved } : i));
  };
  const updateFeedback = async (id: string, status: string) => {
    await apiRequest(`/api/admin/analytics/feedback/${id}`, { method: 'PATCH', body: JSON.stringify({ status }) });
    setFeedback(items => items.map(i => i.id === id ? { ...i, status } : i));
  };

  if (loading) return <div className="min-h-screen bg-white flex items-center justify-center"><Loader2 className="h-10 w-10 animate-spin text-blue-600" /></div>;
  if (!user || !isStaffRole(user.role)) return null;

  const s = overview?.summary || {};
  const p = overview?.previous || {};
  const delta = (a: number, b: number) => b === 0 ? (a > 0 ? '+100%' : '0%') : `${(((a-b)/b)*100).toFixed(0)}%`;

  return (
    <div className="min-h-screen bg-white">
      <main className="pt-24 pb-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-start justify-between gap-4 mb-8">
            <div>
              <Link href="/admin/dashboard" className="text-sm text-gray-500 hover:text-gray-700">← Admin dashboard</Link>
              <h1 className="text-3xl font-bold text-charcoal mt-2">Analytics & Monitoring</h1>
              <p className="text-gray-600 mt-2">Real data from EV Academy. Range: {overview?.range?.start} to {overview?.range?.end} (Asia/Kolkata).</p>
            </div>
            <button onClick={load} className="inline-flex items-center gap-2 px-4 py-2 border border-gray-300 rounded-lg text-sm hover:bg-gray-50"><RefreshCw className="h-4 w-4" />Refresh</button>
          </div>

          {error && <div className="mb-6 p-4 bg-red-50 border border-red-200 text-red-700 rounded-lg">{error}</div>}

          <div className="grid md:grid-cols-4 gap-4 mb-8">
            {[
              { label: 'Registrations', value: s.registrations || 0, prev: p.registrations || 0, icon: Users },
              { label: 'Paid orders', value: s.paidOrders || 0, prev: p.paidOrders || 0, icon: BarChart3 },
              { label: 'Revenue', value: fmtMoney(s.revenue || 0), prevLabel: fmtMoney(p.revenue || 0), delta: delta(s.revenue||0, p.revenue||0), icon: IndianRupee },
              { label: 'Certificates', value: s.certificatesIssued || 0, prev: p.certificatesIssued || 0, icon: Award },
            ].map((c: any) => {
              const Icon = c.icon;
              const d = c.delta ?? delta(Number(c.value)||0, Number(c.prev)||0);
              return (
                <div key={c.label} className="bg-soft-white p-5 rounded-lg border border-gray-200">
                  <div className="flex items-center gap-2 text-sm text-gray-600 mb-2"><Icon className="h-4 w-4 text-blue-600" />{c.label}</div>
                  <div className="text-2xl font-bold text-charcoal">{c.value}</div>
                  <div className="text-xs text-gray-500 mt-1">vs previous period: {c.prevLabel ?? c.prev} ({d})</div>
                </div>
              );
            })}
          </div>

          <div className="grid lg:grid-cols-2 gap-6 mb-8">
            <div className="bg-soft-white p-6 rounded-lg border border-gray-200">
              <h2 className="font-semibold text-charcoal mb-4">Acquisition sources (first-touch registrations)</h2>
              {Object.keys(s.bySource || {}).length === 0 ? <p className="text-sm text-gray-500">No attributed registrations in this range yet.</p> : (
                <div className="space-y-2">
                  {Object.entries(s.bySource || {}).sort((a:any,b:any)=>b[1]-a[1]).slice(0,10).map(([k,v]: any) => (
                    <div key={k} className="flex justify-between text-sm"><span className="text-gray-700">{k}</span><span className="font-medium">{v}</span></div>
                  ))}
                </div>
              )}
              <div className="mt-4 pt-4 border-t border-gray-200 text-sm text-gray-600">
                <div className="flex justify-between"><span>Web</span><span>{s.byChannel?.web || 0}</span></div>
                <div className="flex justify-between"><span>Mobile app</span><span>{s.byChannel?.mobile_app || 0}</span></div>
                <div className="flex justify-between"><span>Unknown</span><span>{s.byChannel?.unknown || 0}</span></div>
              </div>
            </div>

            <div className="bg-soft-white p-6 rounded-lg border border-gray-200">
              <h2 className="font-semibold text-charcoal mb-4">Funnel (same date range)</h2>
              <div className="space-y-3">
                {(overview?.funnel || []).map((step: any) => (
                  <div key={step.label} className="flex items-center justify-between text-sm">
                    <span className="text-gray-700">{step.label}</span>
                    <span className="font-medium text-charcoal">{step.count} {step.conversionFromPrevious != null && <span className="text-gray-500 font-normal">({step.conversionFromPrevious}% from prev)</span>}</span>
                  </div>
                ))}
              </div>
              <p className="text-xs text-gray-500 mt-4">Steps are measured independently in the selected range (real counts). "Started/Paid after register" cohort tracking can be added later.</p>
            </div>
          </div>

          <div className="bg-soft-white p-6 rounded-lg border border-gray-200 mb-8">
            <h2 className="font-semibold text-charcoal mb-4">Google Analytics (GA4)</h2>
            {!ga4?.configured ? (
              <div className="text-sm text-gray-700">
                <p className="font-medium text-charcoal">Connect GA4</p>
                <p className="mt-2 text-gray-600">Set <code>GA4_PROPERTY_ID</code> and <code>GA4_SERVICE_ACCOUNT_JSON</code> in the backend environment to show live GA4 traffic here. The GA4 tag on the website uses <code>NEXT_PUBLIC_GA_MEASUREMENT_ID</code>.</p>
                <ul className="mt-3 list-disc pl-5 text-gray-600 space-y-1">
                  <li>Create/open a GA4 property and web data stream for evacademy.in.</li>
                  <li>Add the measurement ID to Vercel as <code>NEXT_PUBLIC_GA_MEASUREMENT_ID</code>.</li>
                  <li>Create a Google service account, grant it Viewer access to the GA4 property, and set its JSON key as <code>GA4_SERVICE_ACCOUNT_JSON</code> on Render.</li>
                </ul>
              </div>
            ) : ga4?.error ? (
              <p className="text-sm text-amber-700">{ga4.error}</p>
            ) : (
              <div>
                <div className="grid grid-cols-2 md:grid-cols-6 gap-3 mb-4">
                  {[
                    ['Active users', ga4.metrics?.activeUsers],
                    ['New users', ga4.metrics?.newUsers],
                    ['Sessions', ga4.metrics?.sessions],
                    ['Engaged sessions', ga4.metrics?.engagedSessions],
                    ['Avg session (s)', Math.round(ga4.metrics?.averageSessionDuration || 0)],
                    ['Key events', ga4.metrics?.keyEvents],
                  ].map(([label, value]: any) => (
                    <div key={label} className="bg-white border border-gray-200 rounded p-3"><div className="text-xs text-gray-500">{label}</div><div className="text-lg font-semibold">{value ?? 0}</div></div>
                  ))}
                </div>
                <div className="grid md:grid-cols-2 gap-4">
                  <div>
                    <h3 className="text-sm font-medium mb-2">Top pages</h3>
                    <div className="space-y-1 text-sm">{(ga4.topPages||[]).map((r:any)=><div key={r.page} className="flex justify-between gap-4"><span className="truncate text-gray-700">{r.page}</span><span>{r.views}</span></div>)}</div>
                  </div>
                  <div>
                    <h3 className="text-sm font-medium mb-2">Top sources</h3>
                    <div className="space-y-1 text-sm">{(ga4.topSources||[]).map((r:any)=><div key={r.sourceMedium} className="flex justify-between gap-4"><span className="truncate text-gray-700">{r.sourceMedium}</span><span>{r.sessions}</span></div>)}</div>
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className="grid lg:grid-cols-2 gap-6 mb-8">
            <div className="bg-soft-white p-6 rounded-lg border border-gray-200">
              <h2 className="font-semibold text-charcoal mb-4">Top programmes (by revenue)</h2>
              <div className="space-y-2 text-sm">
                {(overview?.topProgrammes||[]).length === 0 ? <p className="text-gray-500">No paid orders in range.</p> : ((overview?.topProgrammes||[]) as any[]).map((p:any)=>(
                  <div key={p.courseId} className="flex justify-between gap-4"><span className="text-gray-700 truncate">{p.courseTitle}</span><span className="font-medium">{p.enrolments} / {fmtMoney(p.revenue)}</span></div>
                ))}
              </div>
            </div>
            <div className="bg-soft-white p-6 rounded-lg border border-gray-200">
              <h2 className="font-semibold text-charcoal mb-4">Recent registrations (masked)</h2>
              <div className="space-y-2 text-sm">
                {(overview?.latestRegistrations||[]).map((r:any,i:number)=>(
                  <div key={i} className="flex justify-between gap-4"><span className="text-gray-700 truncate">{r.name} ({r.email})</span><span className="text-gray-500">{r.source}/{r.channel}</span></div>
                ))}
              </div>
            </div>
          </div>

          <div className="bg-soft-white p-6 rounded-lg border border-gray-200 mb-8">
            <div className="flex items-center justify-between gap-4 mb-4">
              <div>
                <h2 className="font-semibold text-charcoal">Daily / weekly reports</h2>
                <p className="text-sm text-gray-600">Stored in the database. Run manually or via GitHub Actions cron.</p>
              </div>
              <button onClick={runReport} disabled={running} className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm disabled:opacity-60">{running ? 'Running...' : 'Run yesterday report'}</button>
            </div>
            <div className="overflow-auto">
              <table className="w-full text-sm">
                <thead><tr className="text-left text-gray-500 border-b"><th className="py-2 pr-3">Date</th><th className="py-2 pr-3">Regs</th><th className="py-2 pr-3">Paid</th><th className="py-2 pr-3">Revenue</th><th className="py-2 pr-3">Certs</th><th className="py-2 pr-3">Feedback</th></tr></thead>
                <tbody>
                  {reports.length === 0 ? <tr><td className="py-3 text-gray-500" colSpan={6}>No reports yet.</td></tr> : reports.map((r:any)=>(
                    <tr key={r.id || r.date} className="border-b border-gray-100"><td className="py-2 pr-3">{r.date}</td><td className="py-2 pr-3">{r.registrations}</td><td className="py-2 pr-3">{r.paidOrders}</td><td className="py-2 pr-3">{fmtMoney(r.revenue)}</td><td className="py-2 pr-3">{r.certificatesIssued}</td><td className="py-2 pr-3">{r.feedbackCount}</td></tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="grid lg:grid-cols-2 gap-6 mb-8">
            <div className="bg-soft-white p-6 rounded-lg border border-gray-200">
              <h2 className="font-semibold text-charcoal mb-4 flex items-center gap-2"><Bug className="h-4 w-4" />Error logs</h2>
              <div className="space-y-3 max-h-96 overflow-auto">
                {errors.length === 0 ? <p className="text-sm text-gray-500">No errors logged.</p> : errors.slice(0,30).map((e:any)=>(
                  <div key={e.id} className="border border-gray-200 rounded p-3 text-sm bg-white">
                    <div className="flex justify-between gap-3"><span className="font-medium text-charcoal">{e.source || 'backend'} · {e.status || ''}</span><button onClick={()=>resolveError(e.id, !e.resolved)} className="text-xs text-blue-600 hover:underline">{e.resolved ? 'Unresolve' : 'Resolve'}</button></div>
                    <div className="text-gray-700 mt-1 break-words">{e.message}</div>
                    <div className="text-xs text-gray-500 mt-1">{e.route || ''} · count {e.count || 1} · last {fmtDate(e.lastSeen || e.createdAt)}</div>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-soft-white p-6 rounded-lg border border-gray-200">
              <h2 className="font-semibold text-charcoal mb-4 flex items-center gap-2"><MessageSquare className="h-4 w-4" />Feedback</h2>
              <div className="space-y-3 max-h-96 overflow-auto">
                {feedback.length === 0 ? <p className="text-sm text-gray-500">No feedback yet.</p> : feedback.slice(0,30).map((f:any)=>(
                  <div key={f.id} className="border border-gray-200 rounded p-3 text-sm bg-white">
                    <div className="flex justify-between gap-3"><span className="font-medium text-charcoal">{f.rating}/5 · {f.category}</span><select value={f.status} onChange={e=>updateFeedback(f.id, e.target.value)} className="text-xs border border-gray-300 rounded px-2 py-1"><option value="new">new</option><option value="reviewed">reviewed</option><option value="archived">archived</option></select></div>
                    {f.message && <div className="text-gray-700 mt-1">{f.message}</div>}
                    <div className="text-xs text-gray-500 mt-1">{f.pagePath || ''} · {fmtDate(f.createdAt)}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="bg-soft-white p-6 rounded-lg border border-gray-200">
            <h2 className="font-semibold text-charcoal mb-4 flex items-center gap-2"><AlertTriangle className="h-4 w-4" />Monitoring setup</h2>
            <div className="grid md:grid-cols-2 gap-4 text-sm text-gray-700">
              <div className="bg-white border border-gray-200 rounded p-4">
                <p className="font-medium text-charcoal">UptimeRobot (recommended)</p>
                <ol className="list-decimal pl-5 mt-2 space-y-1 text-gray-600">
                  <li>Create a free HTTPS monitor for <code>https://ev-academy-backend.onrender.com/healthz</code>.</li>
                  <li>Create a monitor for <code>https://evacademy.in</code> (or the Vercel URL).</li>
                  <li>Set interval to 5 minutes and add email alert contact.</li>
                  <li>Optional keyword monitor for <code>/api/status</code> containing <code>"status":"ok"</code>.</li>
                </ol>
              </div>
              <div className="bg-white border border-gray-200 rounded p-4">
                <p className="font-medium text-charcoal">GitHub Actions report cron</p>
                <ol className="list-decimal pl-5 mt-2 space-y-1 text-gray-600">
                  <li>Set repo secret <code>REPORT_CRON_SECRET</code> (random string).</li>
                  <li>Set repo secret <code>BACKEND_URL</code> to <code>https://ev-academy-backend.onrender.com</code>.</li>
                  <li>Set Render env <code>REPORT_CRON_SECRET</code> to the same value.</li>
                  <li>Optionally set <code>REPORT_RECIPIENTS</code> (comma-separated emails) on Render.</li>
                  <li>Run the “Daily EV Academy report” workflow manually once to verify.</li>
                </ol>
              </div>
            </div>
          </div>

        </div>
      </main>
    </div>
  );
}
