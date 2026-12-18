import { cacheLife, cacheTag } from 'next/cache';
import { API_URL } from './site';

async function getJson(path: string) {
  const res = await fetch(`${API_URL}${path}`, { signal: AbortSignal.timeout(8000) });
  if (!res.ok) throw new Error(`API ${res.status}`);
  return res.json();
}

export async function getSiteSettings() {
  'use cache';
  cacheLife({ stale: 60, revalidate: 300, expire: 3600 });
  cacheTag('cms', 'settings');
  try { return (await getJson('/api/cms/settings')).settings || null; } catch { return null; }
}

export async function getCmsServices() {
  'use cache';
  cacheLife({ stale: 60, revalidate: 300, expire: 3600 });
  cacheTag('cms', 'services');
  try { return (await getJson('/api/cms/services')).services || []; } catch { return []; }
}

export async function getCmsService(slug: string) {
  'use cache';
  cacheLife({ stale: 60, revalidate: 300, expire: 3600 });
  cacheTag('cms', 'services');
  try { return (await getJson(`/api/cms/services/${encodeURIComponent(slug)}`)).service || null; } catch { return null; }
}

export async function getCmsPartners() {
  'use cache';
  cacheLife({ stale: 60, revalidate: 300, expire: 3600 });
  cacheTag('cms', 'partners');
  try { return (await getJson('/api/cms/partners')).partners || []; } catch { return []; }
}

export async function getCmsTestimonials() {
  'use cache';
  cacheLife({ stale: 60, revalidate: 300, expire: 3600 });
  cacheTag('cms', 'testimonials');
  try { return (await getJson('/api/cms/testimonials')).testimonials || []; } catch { return []; }
}

export async function getCmsFaqs() {
  'use cache';
  cacheLife({ stale: 60, revalidate: 300, expire: 3600 });
  cacheTag('cms', 'faqs');
  try { return (await getJson('/api/cms/faqs')).faqs || []; } catch { return []; }
}

export async function getCmsTeam() {
  'use cache';
  cacheLife({ stale: 60, revalidate: 300, expire: 3600 });
  cacheTag('cms', 'team');
  try { return (await getJson('/api/cms/team')).team || []; } catch { return []; }
}

export async function getCmsMilestones() {
  'use cache';
  cacheLife({ stale: 60, revalidate: 300, expire: 3600 });
  cacheTag('cms', 'milestones');
  try { return (await getJson('/api/cms/milestones')).milestones || []; } catch { return []; }
}

export async function getCmsAchievements() {
  'use cache';
  cacheLife({ stale: 60, revalidate: 300, expire: 3600 });
  cacheTag('cms', 'achievements');
  try { return (await getJson('/api/cms/achievements')).achievements || []; } catch { return []; }
}

export async function getCmsJobs() {
  'use cache';
  cacheLife({ stale: 60, revalidate: 300, expire: 3600 });
  cacheTag('cms', 'jobs');
  try { return (await getJson('/api/cms/jobs')).jobs || []; } catch { return []; }
}

export async function getCmsJob(slug: string) {
  'use cache';
  cacheLife({ stale: 60, revalidate: 300, expire: 3600 });
  cacheTag('cms', 'jobs');
  try { return (await getJson(`/api/cms/jobs/${encodeURIComponent(slug)}`)).job || null; } catch { return null; }
}

export async function getCmsPage(slug: string) {
  'use cache';
  cacheLife({ stale: 60, revalidate: 300, expire: 3600 });
  cacheTag('cms', 'pages');
  try { return (await getJson(`/api/cms/pages/${encodeURIComponent(slug)}`)).page || null; } catch { return null; }
}
