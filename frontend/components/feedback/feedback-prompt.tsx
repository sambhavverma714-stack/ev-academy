'use client';

import { useEffect, useState } from 'react';
import { apiRequest } from '@/lib/api';
import { trackEvent } from '@/lib/analytics';

const KEY = 'ev-feedback-prompt-v1';

export function FeedbackPrompt({ context, programmeId }: { context: 'checkout' | 'certificate' | 'course'; programmeId?: string }) {
  const [open, setOpen] = useState(false);
  const [rating, setRating] = useState(0);
  const [message, setMessage] = useState('');
  const [email, setEmail] = useState('');
  const [consent, setConsent] = useState(false);
  const [status, setStatus] = useState<'idle'|'saving'|'done'|'error'>('idle');
  const [err, setErr] = useState('');

  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw === 'done' || raw === 'dismissed') return;
    } catch {}
    const t = setTimeout(() => setOpen(true), 1200);
    return () => clearTimeout(t);
  }, []);

  const close = (mark: 'dismissed'|'done') => {
    try { localStorage.setItem(KEY, mark); } catch {}
    setOpen(false);
  };

  if (!open || status === 'done') return null;

  const submit = async () => {
    setErr('');
    if (rating < 1 || rating > 5) { setErr('Please select a rating.'); return; }
    if (email && !consent) { setErr('Please tick the consent box if you want us to store your email.'); return; }
    setStatus('saving');
    try {
      await apiRequest('/api/feedback', {
        method: 'POST',
        body: JSON.stringify({
          rating,
          category: context === 'checkout' ? 'programme' : context === 'certificate' ? 'programme' : 'website',
          message,
          pagePath: typeof window !== 'undefined' ? window.location.pathname : '',
          programmeId: programmeId || '',
          email: email || '',
          emailConsent: consent,
          website: '',
        }),
      });
      trackEvent('feedback_submitted', { rating, context });
      setStatus('done');
      close('done');
    } catch (e: any) {
      setStatus('error');
      setErr(e.message || 'Could not send feedback.');
    }
  };

  return (
    <div className="fixed bottom-4 right-4 z-[70] w-[min(92vw,380px)] border border-gray-200 bg-white shadow-2xl rounded-lg p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="font-semibold text-charcoal">Quick feedback</p>
          <p className="text-xs text-gray-600 mt-1">How was your experience? This helps us improve EV Academy.</p>
        </div>
        <button onClick={() => close('dismissed')} className="text-gray-400 hover:text-gray-700 text-sm">✕</button>
      </div>
      <div className="flex gap-2 mt-3">
        {[1,2,3,4,5].map(n => (
          <button key={n} onClick={()=>setRating(n)} className={`h-9 w-9 rounded border text-sm ${rating===n?'bg-blue-600 text-white border-blue-600':'border-gray-300 text-gray-700 hover:bg-gray-50'}`}>{n}</button>
        ))}
      </div>
      <textarea value={message} onChange={e=>setMessage(e.target.value)} placeholder="Anything we should improve? (optional)" className="mt-3 w-full border border-gray-300 rounded p-2 text-sm min-h-[72px]" maxLength={1000} />
      <input value={email} onChange={e=>setEmail(e.target.value)} placeholder="Email for follow-up (optional)" className="mt-2 w-full border border-gray-300 rounded p-2 text-sm" />
      {email && <label className="mt-2 flex gap-2 text-xs text-gray-600"><input type="checkbox" checked={consent} onChange={e=>setConsent(e.target.checked)} /><span>I agree to store my email so EV Academy can follow up.</span></label>}
      {err && <p className="mt-2 text-xs text-red-600">{err}</p>}
      <div className="mt-3 flex justify-end gap-2">
        <button onClick={() => close('dismissed')} className="px-3 py-2 text-sm text-gray-600 hover:text-gray-900">Not now</button>
        <button onClick={submit} disabled={status==='saving'} className="px-3 py-2 text-sm bg-charcoal text-white rounded disabled:opacity-60">{status==='saving'?'Sending...':'Send'}</button>
      </div>
    </div>
  );
}
