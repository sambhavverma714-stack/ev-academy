import { apiRequest } from './api';

function scrub(s: string) {
  return String(s || '')
    .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/ig, '[email]')
    .replace(/Bearer\s+[A-Za-z0-9\-._~+/]+=*/g, 'Bearer [redacted]')
    .replace(/\b\d{6,}\b/g, '[number]')
    .slice(0, 500);
}

export async function reportClientError(err: unknown, route?: string) {
  try {
    const e = err as any;
    const message = scrub(e?.message || String(err || 'Unknown error'));
    const digest = scrub(e?.digest || '');
    const payload = {
      message,
      route: (route || (typeof window !== 'undefined' ? window.location.pathname : '')).slice(0, 200),
      digest,
      browser: typeof navigator !== 'undefined' ? String(navigator.userAgent || '').slice(0, 120) : '',
    };
    await apiRequest('/api/client-errors', { method: 'POST', body: JSON.stringify(payload) });
  } catch {
    // never break UI
  }
}
