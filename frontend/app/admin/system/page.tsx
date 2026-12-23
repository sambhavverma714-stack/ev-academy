'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Loader2, RefreshCw, CheckCircle2, AlertTriangle, XCircle } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { ApiError } from '@/lib/api';

const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5050';

async function adminGet(path: string) {
  const token = typeof window !== 'undefined' ? localStorage.getItem('auth_token') : null;
  const res = await fetch(`${API}${path}`, { headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}) } });
  const data = await res.json();
  if (!res.ok) throw new ApiError(res.status, data.error || 'Request failed', data.requestId);
  return data;
}

function Bool({ ok, label }: { ok: boolean; label: string }) {
  return (
    <div className="flex items-center justify-between py-2 border-b border-gray-100 last:border-0">
      <span className="text-sm text-gray-700">{label}</span>
      <span className={`text-xs font-medium px-2 py-1 rounded ${ok ? 'bg-green-100 text-green-800' : 'bg-amber-100 text-amber-800'}`}>{ok ? 'Configured' : 'Not set'}</span>
    </div>
  );
}

export default function AdminSystemPage() {
  const router = useRouter();
  const { user } = useAuth();
  const [data, setData] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  async function load() {
    setLoading(true);
    setError(null);
    try {
      setData(await adminGet('/api/admin/system'));
    } catch (e: any) {
      setError(e?.message || 'Failed to load system status');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (!user || user.role !== 'admin') { router.push('/auth/login'); return; }
    load();
  }, [user, router]);

  if (!user || user.role !== 'admin') return null;

  return (
    <div className="min-h-screen bg-white">
      <main className="pt-24 pb-16">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-start justify-between gap-4 mb-8">
            <div>
              <p className="text-sm text-gray-500"><Link href="/admin/dashboard" className="hover:underline">Admin</Link> / System</p>
              <h1 className="text-3xl font-bold text-charcoal mt-2">System status</h1>
              <p className="text-gray-600 mt-2">Live status from the backend. Secrets are shown as configured/not set only.</p>
            </div>
            <button onClick={load} className="inline-flex items-center gap-2 px-4 py-2 border border-gray-300 rounded-lg text-sm hover:bg-gray-50"><RefreshCw className="h-4 w-4" />Refresh</button>
          </div>

          {loading && <div className="flex items-center gap-3 text-gray-600"><Loader2 className="h-5 w-5 animate-spin" />Loading system status...</div>}
          {error && <div className="p-4 bg-red-50 border border-red-200 rounded-lg text-red-800 text-sm">{error}</div>}

          {data && (
            <div className="grid lg:grid-cols-2 gap-6">
              <section className="bg-soft-white p-6 rounded-lg border border-gray-200">
                <h2 className="text-lg font-semibold text-charcoal mb-4">App</h2>
                <dl className="space-y-2 text-sm">
                  {[
                    ['Version', data.app?.version],
                    ['Commit', data.app?.commit || 'Not set'],
                    ['Node', data.app?.node],
                    ['Environment', data.app?.env],
                    ['Started', data.app?.startedAt ? new Date(data.app.startedAt).toLocaleString() : '-'],
                    ['Uptime (s)', data.app?.uptimeSeconds],
                    ['RSS memory', data.memory?.rss ? `${Math.round(data.memory.rss / 1024 / 1024)} MB` : '-'],
                    ['Heap used', data.memory?.heapUsed ? `${Math.round(data.memory.heapUsed / 1024 / 1024)} MB` : '-'],
                  ].map(([k, v]) => (
                    <div key={String(k)} className="flex justify-between gap-4 border-b border-gray-100 py-2 last:border-0"><dt className="text-gray-600">{k}</dt><dd className="text-charcoal font-medium text-right break-all">{String(v ?? '-')}</dd></div>
                  ))}
                </dl>
              </section>

              <section className="bg-soft-white p-6 rounded-lg border border-gray-200">
                <h2 className="text-lg font-semibold text-charcoal mb-4">Database</h2>
                <div className="flex items-center gap-2 mb-3">
                  {data.db?.ok ? <CheckCircle2 className="h-5 w-5 text-green-600" /> : <XCircle className="h-5 w-5 text-red-600" />}
                  <span className="text-sm font-medium">{data.db?.ok ? 'Connected' : 'Problem'}</span>
                  <span className="text-sm text-gray-500">({data.db?.mode})</span>
                </div>
                <p className="text-sm text-gray-600">Latency: {data.db?.latencyMs ?? '-'} ms</p>
              </section>

              <section className="bg-soft-white p-6 rounded-lg border border-gray-200">
                <h2 className="text-lg font-semibold text-charcoal mb-4">Backup</h2>
                {data.backup?.lastBackup ? (
                  <div className="space-y-2 text-sm">
                    <div className="flex items-center gap-2">
                      {data.backup.warning ? <AlertTriangle className="h-5 w-5 text-amber-600" /> : <CheckCircle2 className="h-5 w-5 text-green-600" />}
                      <span className="font-medium">{data.backup.warning ? 'Backup is old or missing' : 'Backup recent'}</span>
                    </div>
                    <p><span className="text-gray-600">Last backup:</span> {new Date(data.backup.lastBackup.at).toLocaleString()}</p>
                    <p><span className="text-gray-600">Age:</span> {data.backup.ageHours === null ? '-' : `${data.backup.ageHours.toFixed(1)} hours`}</p>
                    <p><span className="text-gray-600">Documents:</span> {data.backup.lastBackup.totalDocuments}</p>
                    <p className="break-all"><span className="text-gray-600">Checksum:</span> <span className="font-mono text-xs">{data.backup.lastBackup.checksumSha256}</span></p>
                  </div>
                ) : (
                  <div className="flex items-center gap-2 text-amber-800 bg-amber-50 border border-amber-200 rounded p-3 text-sm">
                    <AlertTriangle className="h-5 w-5" />
                    <span>No backup status recorded yet. Run the backup workflow.</span>
                  </div>
                )}
              </section>

              <section className="bg-soft-white p-6 rounded-lg border border-gray-200">
                <h2 className="text-lg font-semibold text-charcoal mb-4">Reports & Errors</h2>
                <div className="space-y-2 text-sm">
                  <p><span className="text-gray-600">Last daily report:</span> {data.reports?.lastDailyReport ? `${data.reports.lastDailyReport.date} (${data.reports.lastDailyReport.generatedAt ? new Date(data.reports.lastDailyReport.generatedAt).toLocaleString() : 'time unknown'})` : 'None'}</p>
                  <p><span className="text-gray-600">Unresolved errors:</span> {data.errors?.unresolved ?? '-'}</p>
                  <p><span className="text-gray-600">Error events (24h):</span> {data.errors?.last24hCount ?? '-'}</p>
                  <p><span className="text-gray-600">Tracked error fingerprints:</span> {data.errors?.totalTracked ?? '-'}</p>
                  <p><span className="text-gray-600">Scheduled blog posts:</span> {data.blogQueue?.scheduledCount ?? '-'} (next: {data.blogQueue?.nextScheduledAt ? new Date(data.blogQueue.nextScheduledAt).toLocaleString() : 'none'})</p>
                  <p><span className="text-gray-600">Blog queue days remaining:</span> {data.blogQueue?.daysRemaining ?? '-'}</p>
                </div>
              </section>

              <section className="bg-soft-white p-6 rounded-lg border border-gray-200">
                <h2 className="text-lg font-semibold text-charcoal mb-4">Integrations (configured)</h2>
                <div>
                  {Object.entries(data.integrations || {}).map(([k, v]) => (
                    <Bool key={k} ok={!!v} label={k} />
                  ))}
                </div>
              </section>

              <section className="bg-soft-white p-6 rounded-lg border border-gray-200">
                <h2 className="text-lg font-semibold text-charcoal mb-4">SSL</h2>
                {data.ssl?.results?.length ? (
                  <div className="space-y-3">
                    <p className="text-sm text-gray-600">Last check: {data.ssl.checkedAt ? new Date(data.ssl.checkedAt).toLocaleString() : '-'}</p>
                    {data.ssl.results.map((r: any) => (
                      <div key={r.host} className="p-3 bg-white border border-gray-200 rounded text-sm">
                        <div className="flex items-center justify-between gap-3">
                          <span className="font-medium text-charcoal">{r.host}</span>
                          <span className={`text-xs px-2 py-1 rounded ${r.ok ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>{r.ok ? 'OK' : 'Problem'}</span>
                        </div>
                        <p className="text-gray-600 mt-1">Days left: {r.daysLeft ?? '-'} · Expires: {r.validTo ? new Date(r.validTo).toLocaleDateString() : '-'}</p>
                        {r.error ? <p className="text-red-700 mt-1">{r.error}</p> : null}
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-amber-800 bg-amber-50 border border-amber-200 rounded p-3">No SSL check recorded yet. Run the SSL workflow or <code>node scripts/check-ssl.mjs</code>.</p>
                )}
              </section>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
