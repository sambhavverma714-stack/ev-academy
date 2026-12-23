#!/usr/bin/env node
/**
 * Smoke test for EV Academy.
 * Usage:
 *   SITE_URL=https://ev-academy-1fed.vercel.app API_URL=https://ev-academy-backend.onrender.com node scripts/smoke-test.mjs
 * Exits non-zero on failure.
 */
const SITE_URL = (process.env.SITE_URL || 'http://localhost:3000').replace(/\/$/, '');
const API_URL = (process.env.API_URL || 'http://localhost:5050').replace(/\/$/, '');

const results = [];
function record(name, ok, detail = '') {
  results.push({ name, ok, detail });
  const icon = ok ? 'PASS' : 'FAIL';
  console.log(`${icon}  ${name}${detail ? ' — ' + detail : ''}`);
}

async function fetchText(url, options = {}) {
  const res = await fetch(url, { redirect: 'follow', ...options });
  const text = await res.text();
  return { res, text };
}

function hasOneH1(html) {
  const matches = html.match(/<h1\b/gi) || [];
  return matches.length === 1;
}
function extractTag(html, re) {
  const m = html.match(re);
  return m ? m[1].trim() : '';
}

async function checkPage(path, opts = {}) {
  const url = path.startsWith('http') ? path : `${SITE_URL}${path}`;
  try {
    const { res, text } = await fetchText(url);
    const okStatus = res.status === 200;
    record(`${path} status`, okStatus, `status=${res.status}`);
    if (!okStatus) return { url, text, ok: false };
    const h1ok = hasOneH1(text);
    record(`${path} has one h1`, h1ok, `h1 count=${(text.match(/<h1\b/gi)||[]).length}`);
    const title = extractTag(text, /<title[^>]*>([^<]*)<\/title>/i);
    record(`${path} has title`, !!title, title ? title.slice(0, 80) : 'missing');
    const desc = extractTag(text, /<meta[^>]+name=["']description["'][^>]+content=["']([^"']*)["']/i)
      || extractTag(text, /<meta[^>]+content=["']([^"']*)["'][^>]+name=["']description["']/i);
    record(`${path} has meta description`, !!desc, desc ? desc.slice(0, 80) : 'missing');
    const canonical = extractTag(text, /<link[^>]+rel=["']canonical["'][^>]+href=["']([^"']+)["']/i)
      || extractTag(text, /<link[^>]+href=["']([^"']+)["'][^>]+rel=["']canonical["']/i);
    const canonicalOk = !canonical || canonical.startsWith(SITE_URL) || canonical.startsWith('/');
    record(`${path} canonical`, canonicalOk, canonical || '(none)');
    const lower = text.toLowerCase();
    const bad = ['lorem ipsum', 'todo', 'undefined', 'nan', '[object object'];
    const foundBad = bad.filter(b => lower.includes(b));
    // "undefined"/"nan" can appear in minified JS; only flag if visible-ish in body text-ish small pages.
    const visibleBad = foundBad.filter(b => !['undefined','nan'].includes(b));
    record(`${path} no obvious placeholders`, visibleBad.length === 0, visibleBad.join(', ') || 'ok');
    const hasLocalhost = lower.includes('localhost:5050') || lower.includes('localhost:3000');
    record(`${path} no localhost leak`, !hasLocalhost, hasLocalhost ? 'found localhost' : 'ok');
    return { url, text, ok: okStatus && h1ok };
  } catch (e) {
    record(`${path} fetch`, false, e.message);
    return { url, text: '', ok: false };
  }
}

async function checkApi(path, expected = 200) {
  const url = `${API_URL}${path}`;
  try {
    const res = await fetch(url, { redirect: 'follow' });
    const ok = res.status === expected;
    record(`API ${path}`, ok, `status=${res.status} (expected ${expected})`);
    return res;
  } catch (e) {
    record(`API ${path}`, false, e.message);
    return null;
  }
}

function extractInternalLinks(html) {
  const links = new Set();
  const re = /href=["'](\/[^"'#\s]*)["']/g;
  let m;
  while ((m = re.exec(html))) {
    const p = m[1];
    if (p.startsWith('/api') || p.startsWith('/_next') || p.startsWith('/favicon') || p.match(/\.(png|jpg|jpeg|svg|webp|ico|css|js|xml|txt)$/i)) continue;
    links.add(p);
  }
  return [...links];
}

async function main() {
  console.log(`SMOKE TEST`);
  console.log(`SITE_URL=${SITE_URL}`);
  console.log(`API_URL=${API_URL}`);
  console.log('');

  // API health
  await checkApi('/healthz', 200);
  await checkApi('/api/status', 200);
  await checkApi('/api/courses', 200);
  await checkApi('/api/blog', 200);

  // Public pages
  const pages = [
    '/', '/about', '/services', '/blog', '/careers', '/contact',
    '/partners', '/testimonials', '/faq', '/privacy', '/terms',
    '/courses', '/verify-certificate', '/app', '/status', '/offline',
  ];

  const pageResults = [];
  for (const p of pages) {
    pageResults.push(await checkPage(p));
  }

  // Dynamic pages (best effort)
  try {
    const res = await fetch(`${API_URL}/api/courses`);
    const data = await res.json();
    const first = data?.courses?.[0];
    if (first?.id) await checkPage(`/courses/${first.id}`);
  } catch (e) { record('Fetch course for dynamic page', false, e.message); }

  try {
    const res = await fetch(`${API_URL}/api/blog`);
    const data = await res.json();
    const first = data?.posts?.[0];
    if (first?.slug) await checkPage(`/blog/${first.slug}`);
  } catch (e) { record('Fetch blog post for dynamic page', false, e.message); }

  // Files
  for (const p of ['/robots.txt', '/sitemap.xml', '/llms.txt', '/manifest.webmanifest']) {
    try {
      const { res, text } = await fetchText(`${SITE_URL}${p}`);
      record(`${p} status`, res.status === 200, `status=${res.status}`);
      if (p === '/robots.txt') record('robots has sitemap', /sitemap/i.test(text));
      if (p === '/sitemap.xml') record('sitemap has url', /<url|<loc/i.test(text));
      if (p === '/llms.txt') record('llms.txt has EV Academy', /ev academy/i.test(text));
    } catch (e) {
      record(`${p} fetch`, false, e.message);
    }
  }
  // RSS
  try {
    const { res, text } = await fetchText(`${SITE_URL}/blog/rss.xml`);
    record('/blog/rss.xml status', res.status === 200, `status=${res.status}`);
    record('rss has xml/rss', /<rss|<feed|<\?xml/i.test(text));
  } catch (e) { record('/blog/rss.xml fetch', false, e.message); }

  // Crawl internal links found on key pages
  const crawled = new Set(pages);
  const toCrawl = new Set();
  for (const r of pageResults) {
    if (!r.text) continue;
    for (const link of extractInternalLinks(r.text)) {
      if (!crawled.has(link) && toCrawl.size < 40) toCrawl.add(link);
    }
  }
  console.log('');
  console.log(`CRAWL: checking ${toCrawl.size} internal links discovered on public pages`);
  for (const link of [...toCrawl].sort()) {
    crawled.add(link);
    try {
      const res = await fetch(`${SITE_URL}${link}`, { redirect: 'follow' });
      record(`crawl ${link}`, res.status === 200, `status=${res.status}`);
    } catch (e) {
      record(`crawl ${link}`, false, e.message);
    }
  }

  console.log('');
  const passed = results.filter(r => r.ok).length;
  const failed = results.filter(r => !r.ok).length;
  console.log(`SUMMARY: ${passed} passed, ${failed} failed, ${results.length} checks`);
  if (failed > 0) process.exit(1);
}

main().catch(e => { console.error(e); process.exit(1); });
