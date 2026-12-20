'use client';

import { Suspense, useEffect, useState } from 'react';
import Script from 'next/script';
import { usePathname } from 'next/navigation';
import { GA_MEASUREMENT_ID, captureFirstTouch, getConsent, hasAnalyticsConsent, pageview } from '@/lib/analytics';

function PageViewTracker() {
  const pathname = usePathname();
  useEffect(() => {
    if (!pathname) return;
    pageview(pathname);
  }, [pathname]);
  return null;
}

export function AnalyticsProvider() {
  const [consent, setConsentState] = useState<'granted' | 'denied' | 'unset'>('unset');
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const sync = () => setConsentState(getConsent());
    sync();
    setMounted(true);
    window.addEventListener('ev:open-cookie-settings', sync);
    window.addEventListener('storage', sync);
    // also poll once after click by listening to focus? simpler: custom event on change
    window.addEventListener('ev:consent-changed', sync);
    return () => {
      window.removeEventListener('ev:open-cookie-settings', sync);
      window.removeEventListener('storage', sync);
      window.removeEventListener('ev:consent-changed', sync);
    };
  }, []);

  // When consent becomes granted, capture first touch
  useEffect(() => {
    if (consent === 'granted') captureFirstTouch();
  }, [consent]);

  const enabled = mounted && consent === 'granted' && !!GA_MEASUREMENT_ID;

  return (
    <>
      {enabled && (
        <>
          <Script
            src={`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(GA_MEASUREMENT_ID)}`}
            strategy="afterInteractive"
          />
          <Script id="ga4-init" strategy="afterInteractive">
            {`
              window.dataLayer = window.dataLayer || [];
              function gtag(){dataLayer.push(arguments);}
              window.gtag = gtag;
              gtag('consent', 'default', {
                analytics_storage: 'granted',
                ad_storage: 'denied',
                ad_user_data: 'denied',
                ad_personalization: 'denied'
              });
              gtag('js', new Date());
              gtag('config', '${GA_MEASUREMENT_ID}', { anonymize_ip: true, send_page_view: false });
            `}
          </Script>
          <Suspense fallback={null}>
            <PageViewTracker />
          </Suspense>
        </>
      )}
    </>
  );
}
