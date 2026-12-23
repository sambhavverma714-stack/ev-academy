'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Loader2, RefreshCw, Mail, CheckCircle2, AlertTriangle } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { ApiError } from '@/lib/api';

const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5050';

async function adminFetch(path: string, options: RequestInit = {}) {
  const token = typeof window !== 'undefined' ? localStorage.getItem('auth_token') : null;
  const res = await fetch(`${API}${path}`, {
    ...options,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}), ...(options.headers as any || {}) },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(res.status, data.error || 'Request failed', data.requestId);
  return data;
}

export default function AdminEmailHealthPage() {
  const router = useRouter();
  const { user } = useAuth();
  const [health, setHealth] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [result, setResult] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function load() {
    setLoading(true); setError(null);
    try { setHealth(await adminFetch('/api/admin/email-health')); }
    catch (e: any) { setError(e?.message || 'Failed to load'); }
    finally { setLoading(false); }
  }

  async function sendTest() {
    setSending(true); setResult(null); setError(null);
    try {
      const r = await adminFetch('/api/admin/email-test', { method: 'POST', body: JSON.stringify({ to: user?.email }) });
      setResult(`Test email requested. sent=${String(r.sent)} dev=${String(r.dev)} to=${r.to || user?.email}`);
    } catch (e: any) { setError(e?.message || 'Failed to send test email'); }
    finally { setSending(false); }
  }

  useEffect(() => { if (!user || user.role !== 'admin') { router.push('/auth/login'); return; } load(); }, [user, router]);
  if (!user || user.role !== 'admin') return null;

  return (
    <div className="min-h-screen bg-white">
      <main className="pt-24 pb-16">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
          <p className="text-sm text-gray-500"><Link href="/admin/dashboard" className="hover:underline">Admin</Link> / Email health</p>
          <div className="flex items-start justify-between gap-4 mt-2 mb-8">
            <div>
              <h1 className="text-3xl font-bold text-charcoal">Email health</h1>
              <p className="text-gray-600 mt-2">Checks email configuration and sends a test email to your own admin address.</p>
            </div>
            <button onClick={load} className="inline-flex items-center gap-2 px-4 py-2 border border-gray-300 rounded-lg text-sm hover:bg-gray-50"><RefreshCw className="h-4 w-4" />Refresh</button>
          </div>

          {loading && <div className="flex items-center gap-3 text-gray-600"><Loader2 className="h-5 w-5 animate-spin" />Loading...</div>}
          {error && <div className="p-4 bg-red-50 border border-red-200 rounded-lg text-red-800 text-sm mb-4">{error}</div>}
          {result && <div className="p-4 bg-green-50 border border-green-200 rounded-lg text-green-800 text-sm mb-4">{result}</div>}

          {health && (
            <div className="bg-soft-white p-6 rounded-lg border border-gray-200 space-y-4">
              <div className="flex items-center gap-2">
                {health.configured ? <CheckCircle2 className="h-5 w-5 text-green-600" /> : <AlertTriangle className="h-5 w-5 text-amber-600" />}
                <span className="font-medium text-charcoal">{health.configured ? `Provider configured: ${health.provider}` : 'No email provider configured'}</span>
              </div>
              <dl className="text-sm space-y-2">
                <div className="flex justify-between"><dt className="text-gray-600">From email</dt><dd className="text-charcoal">{health.fromEmail || '(not set)'}</dd></div>
                <div className="flex justify-between"><dt className="text-gray-600">From name set</dt><dd className="text-charcoal">{String(health.fromNameSet)}</dd></div>
                <div className="flex justify-between"><dt className="text-gray-600">APP_URL set</dt><dd className="text-charcoal">{String(health.appUrlSet)}</dd></div>
                <div className="flex justify-between"><dt className="text-gray-600">Admin email (recipient)</dt><dd className="text-charcoal">{user.email}</dd></div>
              </dl>
              <div className="text-sm text-gray-600 space-y-1">
                {(health.notes || []).map((n: string, i: number) => <p key={i}>• {n}</p>)}
              </div>
              <button onClick={sendTest} disabled={sending || !health.configured} className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50">
                {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Mail className="h-4 w-4" />}
                Send test email to me
              </button>
              <p className="text-xs text-gray-500">The test email is only sent to your signed-in admin email. Rate limited.</p>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
