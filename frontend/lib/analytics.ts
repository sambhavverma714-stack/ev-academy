export const GA_MEASUREMENT_ID = (process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID || '').trim();

export type ConsentState = 'granted' | 'denied' | 'unset';

const CONSENT_KEY = 'ev-consent-v1';
const FIRST_TOUCH_KEY = 'ev-first-touch-v1';
const PURCHASE_SENT_KEY = 'ev-purchase-sent-v1';
const BLOG_READ_KEY = 'ev-blog-read-v1';

type FirstTouch = {
  source: string;
  medium: string;
  campaign: string;
  content: string;
  term: string;
  referrerHost: string;
  landingPath: string;
  capturedAt: string;
  channel: 'web';
};

export function getConsent(): ConsentState {
  if (typeof window === 'undefined') return 'unset';
  const v = localStorage.getItem(CONSENT_KEY);
  if (v === 'granted' || v === 'denied') return v;
  return 'unset';
}

export function setConsent(value: 'granted' | 'denied') {
  if (typeof window === 'undefined') return;
  localStorage.setItem(CONSENT_KEY, value);
  // update gtag consent if present
  if (typeof window.gtag === 'function') {
    window.gtag('consent', 'update', {
      analytics_storage: value === 'granted' ? 'granted' : 'denied',
      ad_storage: 'denied',
      ad_user_data: 'denied',
      ad_personalization: 'denied',
    });
  }
  if (value === 'granted') {
    captureFirstTouch();
  }
  window.dispatchEvent(new Event('ev:consent-changed'));
}

export function hasAnalyticsConsent(): boolean {
  return getConsent() === 'granted';
}

export function canTrack(): boolean {
  return !!GA_MEASUREMENT_ID && hasAnalyticsConsent() && typeof window !== 'undefined';
}

function safeGet(key: string): string | null {
  try { return localStorage.getItem(key); } catch { return null; }
}
function safeSet(key: string, value: string) {
  try { localStorage.setItem(key, value); } catch {}
}

function classifyReferrer(host: string): { source: string; medium: string } {
  const h = host.toLowerCase();
  if (!h) return { source: 'direct', medium: 'none' };
  const search = ['google.', 'bing.com', 'duckduckgo.com', 'yahoo.', 'baidu.com', 'yandex.'];
  if (search.some(s => h.includes(s))) return { source: h, medium: 'organic' };
  const social = ['facebook.com', 'instagram.com', 'linkedin.com', 't.co', 'twitter.com', 'x.com', 'youtube.com', 'whatsapp.com'];
  if (social.some(s => h === s || h.endsWith('.' + s))) return { source: h, medium: 'social' };
  return { source: h, medium: 'referral' };
}

export function captureFirstTouch() {
  if (typeof window === 'undefined') return;
  if (!hasAnalyticsConsent()) return;
  if (safeGet(FIRST_TOUCH_KEY)) return; // never overwrite
  const params = new URLSearchParams(window.location.search);
  const utmSource = (params.get('utm_source') || '').trim().slice(0, 100);
  const utmMedium = (params.get('utm_medium') || '').trim().slice(0, 100);
  const utmCampaign = (params.get('utm_campaign') || '').trim().slice(0, 100);
  const utmContent = (params.get('utm_content') || '').trim().slice(0, 100);
  const utmTerm = (params.get('utm_term') || '').trim().slice(0, 100);

  let referrerHost = '';
  try {
    if (document.referrer) {
      const u = new URL(document.referrer);
      if (u.host !== window.location.host) referrerHost = u.host.slice(0, 120);
    }
  } catch {}

  const derived = classifyReferrer(referrerHost);
  const touch: FirstTouch = {
    source: utmSource || derived.source,
    medium: utmMedium || derived.medium,
    campaign: utmCampaign,
    content: utmContent,
    term: utmTerm,
    referrerHost,
    landingPath: (window.location.pathname || '/').slice(0, 200),
    capturedAt: new Date().toISOString(),
    channel: 'web',
  };
  safeSet(FIRST_TOUCH_KEY, JSON.stringify(touch));
}

export function getFirstTouch(): FirstTouch | null {
  if (typeof window === 'undefined') return null;
  if (!hasAnalyticsConsent()) return null;
  const raw = safeGet(FIRST_TOUCH_KEY);
  if (!raw) return null;
  try { return JSON.parse(raw) as FirstTouch; } catch { return null; }
}

export function pageview(url: string) {
  if (!canTrack()) return;
  window.gtag?.('event', 'page_view', { page_path: url });
}

type EventParams = Record<string, string | number | boolean | undefined | null>;

export function trackEvent(name: string, params: EventParams = {}) {
  if (!canTrack()) return;
  // strip undefined/null
  const clean: Record<string, string | number | boolean> = {};
  for (const [k, v] of Object.entries(params)) {
    if (v === undefined || v === null) continue;
    clean[k] = v;
  }
  window.gtag?.('event', name, clean);
}

export function trackPurchaseOnce(transactionId: string, value: number, currency: string, items: any[]) {
  if (!canTrack()) return;
  if (!transactionId) return;
  let sent: string[] = [];
  try { sent = JSON.parse(safeGet(PURCHASE_SENT_KEY) || '[]'); } catch { sent = []; }
  if (sent.includes(transactionId)) return;
  trackEvent('purchase', { transaction_id: transactionId, value, currency });
  // also send items via gtag directly for ecommerce
  try {
    window.gtag?.('event', 'purchase', { transaction_id: transactionId, value, currency, items });
  } catch {}
  sent.push(transactionId);
  if (sent.length > 50) sent = sent.slice(-50);
  safeSet(PURCHASE_SENT_KEY, JSON.stringify(sent));
}

export function markBlogReadOnce(slug: string) {
  if (!canTrack()) return false;
  let seen: string[] = [];
  try { seen = JSON.parse(safeGet(BLOG_READ_KEY) || '[]'); } catch { seen = []; }
  if (seen.includes(slug)) return false;
  seen.push(slug);
  if (seen.length > 200) seen = seen.slice(-200);
  safeSet(BLOG_READ_KEY, JSON.stringify(seen));
  trackEvent('blog_read', { blog_slug: slug });
  return true;
}

declare global {
  interface Window {
    gtag?: (...args: any[]) => void;
    dataLayer?: any[];
  }
}
