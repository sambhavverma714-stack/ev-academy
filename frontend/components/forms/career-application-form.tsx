'use client';

import { useState } from 'react';
import { cmsApi } from '@/lib/api';
import { trackEvent } from '@/lib/analytics';

type Props = { jobSlug?: string; jobTitle?: string };

export function CareerApplicationForm({ jobSlug, jobTitle }: Props) {
  const [form, setForm] = useState({ name: '', email: '', phone: '', coverNote: '', resumeUrl: '', consent: false, website: '' });
  const [status, setStatus] = useState<'idle'|'saving'|'ok'|'error'>('idle');
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string,string>>({});

  const set = (k: string, v: any) => setForm(f => ({ ...f, [k]: v }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus('saving'); setError(''); setFieldErrors({});
    try {
      if (jobSlug) await cmsApi.applyJob(jobSlug, form);
      else await cmsApi.applyTalentPool(form);
      trackEvent('generate_lead', { lead_type: 'career' });
      setStatus('ok');
      setForm({ name: '', email: '', phone: '', coverNote: '', resumeUrl: '', consent: false, website: '' });
    } catch (err: any) {
      setStatus('error');
      setError(err?.message || 'Something went wrong. Please try again.');
      if (err?.data?.errors) setFieldErrors(err.data.errors);
    }
  };

  if (status === 'ok') {
    return <div className="border border-green-500/30 bg-green-500/10 p-6 text-green-200">Thank you. Your application has been received.</div>;
  }

  const input = "w-full px-4 py-3 bg-white/[0.03] border border-white/15 text-white placeholder:text-white/30 rounded-sm focus:outline-none focus:border-accent-soft";
  const label = "block text-sm text-white/70 mb-2";
  return (
    <form onSubmit={submit} className="space-y-5 border border-white/10 bg-white/[0.02] p-6 sm:p-8">
      {jobTitle && <p className="text-sm text-white/50">Applying for: <span className="text-white/80">{jobTitle}</span></p>}
      <div className="hidden" aria-hidden="true">
        <label>Website<input tabIndex={-1} autoComplete="off" value={form.website} onChange={e => set('website', e.target.value)} /></label>
      </div>
      <div>
        <label className={label} htmlFor="app-name">Full name *</label>
        <input id="app-name" className={input} value={form.name} onChange={e => set('name', e.target.value)} required maxLength={120} />
        {fieldErrors.name && <p className="mt-2 text-xs text-red-300">{fieldErrors.name}</p>}
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label className={label} htmlFor="app-email">Email *</label>
          <input id="app-email" type="email" className={input} value={form.email} onChange={e => set('email', e.target.value)} required maxLength={120} />
          {fieldErrors.email && <p className="mt-2 text-xs text-red-300">{fieldErrors.email}</p>}
        </div>
        <div>
          <label className={label} htmlFor="app-phone">Phone *</label>
          <input id="app-phone" className={input} value={form.phone} onChange={e => set('phone', e.target.value)} required maxLength={40} />
          {fieldErrors.phone && <p className="mt-2 text-xs text-red-300">{fieldErrors.phone}</p>}
        </div>
      </div>
      <div>
        <label className={label} htmlFor="app-note">Cover note</label>
        <textarea id="app-note" className={input} rows={5} value={form.coverNote} onChange={e => set('coverNote', e.target.value)} maxLength={5000} placeholder="A short note about your experience and interest." />
      </div>
      <div>
        <label className={label} htmlFor="app-resume">Resume link (https URL, optional)</label>
        <input id="app-resume" className={input} value={form.resumeUrl} onChange={e => set('resumeUrl', e.target.value)} placeholder="https://..." maxLength={500} />
        <p className="mt-2 text-xs text-white/40">If Cloudinary uploads are not configured, paste a secure link to your resume (PDF).</p>
        {fieldErrors.resumeUrl && <p className="mt-2 text-xs text-red-300">{fieldErrors.resumeUrl}</p>}
      </div>
      <label className="flex items-start gap-3 text-sm text-white/65">
        <input type="checkbox" checked={form.consent} onChange={e => set('consent', e.target.checked)} className="mt-1" required />
        <span>I consent to EV Academy storing this information for recruitment-related communication. *</span>
      </label>
      {fieldErrors.consent && <p className="text-xs text-red-300">{fieldErrors.consent}</p>}
      {error && <div className="text-sm text-red-300">{error}</div>}
      <button type="submit" disabled={status==='saving'} className="inline-flex items-center justify-center px-6 py-3 bg-white text-ink font-semibold text-sm uppercase tracking-[0.18em] disabled:opacity-60">
        {status === 'saving' ? 'Submitting...' : 'Submit application'}
      </button>
    </form>
  );
}

export function TalentPoolForm() {
  return <CareerApplicationForm />;
}
