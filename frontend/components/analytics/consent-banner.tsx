'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { getConsent, setConsent, type ConsentState } from '@/lib/analytics';

const OPEN_EVENT = 'ev:open-cookie-settings';

export function openCookieSettings() {
  if (typeof window !== 'undefined') window.dispatchEvent(new Event(OPEN_EVENT));
}

export function ConsentBanner() {
  const [consent, setConsentState] = useState<ConsentState>('granted'); // default hidden until mounted
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setConsentState(getConsent());
    setMounted(true);
    const open = () => setConsentState('unset');
    window.addEventListener(OPEN_EVENT, open);
    return () => window.removeEventListener(OPEN_EVENT, open);
  }, []);

  if (!mounted || consent !== 'unset') return null;

  const choose = (value: 'granted' | 'denied') => {
    setConsent(value);
    setConsentState(value);
  };

  return (
    <div className="fixed inset-x-0 bottom-0 z-[80] p-4 sm:p-6" role="dialog" aria-label="Cookie consent" aria-live="polite">
      <div className="mx-auto max-w-4xl border border-white/15 bg-[#0B0F14]/95 backdrop-blur-xl shadow-2xl p-5 sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="max-w-2xl">
            <p className="text-sm font-semibold text-white">Cookies and analytics</p>
            <p className="mt-2 text-sm leading-relaxed text-white/65">
              We use analytics cookies only if you accept, to understand website traffic and improve EV Academy. We do not use advertising cookies. See our{' '}
              <Link href="/privacy" className="underline text-white/85 hover:text-white">Privacy Policy</Link>.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-3 shrink-0">
            <button type="button" onClick={() => choose('denied')} className="px-4 py-2.5 border border-white/20 text-sm text-white/85 hover:bg-white/5">
              Reject
            </button>
            <button type="button" onClick={() => choose('granted')} className="px-4 py-2.5 bg-white text-ink text-sm font-semibold hover:bg-gray-100">
              Accept
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
