#!/usr/bin/env node
/**
 * Schedule the 30 EV Academy blog posts via the admin API.
 * Reads BLOG_API_URL, ADMIN_EMAIL, ADMIN_PASSWORD from environment only.
 *
 * Usage:
 *   BLOG_API_URL=... ADMIN_EMAIL=... ADMIN_PASSWORD=... node scripts/schedule-blog-posts.mjs --dry-run
 *   BLOG_API_URL=... ADMIN_EMAIL=... ADMIN_PASSWORD=... node scripts/schedule-blog-posts.mjs
 *   BLOG_API_URL=... ADMIN_EMAIL=... ADMIN_PASSWORD=... node scripts/schedule-blog-posts.mjs --only 3
 *   BLOG_API_URL=... ADMIN_EMAIL=... ADMIN_PASSWORD=... node scripts/schedule-blog-posts.mjs --unschedule-all
 */
import fs from 'node:fs';
import path from 'node:path';

const args = process.argv.slice(2);
const DRY_RUN = args.includes('--dry-run');
const UNSCHEDULE_ALL = args.includes('--unschedule-all');
const CONTINUE_AFTER_LAST = args.includes('--continue-after-last');
const onlyIdx = args.indexOf('--only');
const ONLY_DAY = onlyIdx !== -1 ? Number(args[onlyIdx + 1]) : null;
const batchIdx = args.indexOf('--batch');
const BATCH = batchIdx !== -1 ? Number(args[batchIdx + 1]) : 1;

const API_URL = (process.env.BLOG_API_URL || '').replace(/\/$/, '');
const ADMIN_EMAIL = process.env.ADMIN_EMAIL || '';
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || '';

function fail(msg) { console.error('Error: ' + msg); process.exit(1); }
if (!API_URL) fail('BLOG_API_URL is required (e.g. https://your-api.onrender.com)');
if (!ADMIN_EMAIL) fail('ADMIN_EMAIL is required');
if (!ADMIN_PASSWORD) fail('ADMIN_PASSWORD is required');
if (![1,2].includes(BATCH)) fail('--batch must be 1 or 2');
const MAX_DAY = BATCH === 2 ? 90 : 30;
if (ONLY_DAY !== null && (!Number.isInteger(ONLY_DAY) || ONLY_DAY < 1 || ONLY_DAY > MAX_DAY)) fail(`--only must be a day number between 1 and ${MAX_DAY}`);

const CONTENT_DIR = path.resolve(BATCH === 2 ? 'content/blog/batch2' : 'content/blog');

function parseFrontmatter(raw) {
  const m = raw.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  if (!m) return { fm: {}, body: raw };
  const fm = {};
  const lines = m[1].split('\n');
  let key = null; let listMode = false;
  for (const line of lines) {
    const kv = line.match(/^([A-Za-z][A-Za-z0-9]*):\s*(.*)$/);
    if (kv) {
      key = kv[1]; const val = kv[2];
      if (val === '') { fm[key] = []; listMode = true; }
      else { fm[key] = val.replace(/^"|"$/g, '').replace(/^'|'$/g, ''); listMode = false; }
    } else if (listMode && /^\s*-\s+/.test(line)) {
      fm[key].push(line.replace(/^\s*-\s+/, '').trim().replace(/^"|"$/g, ''));
    }
  }
  return { fm, body: m[2].replace(/^\n+/, '') };
}

function loadPosts() {
  const files = fs.readdirSync(CONTENT_DIR).filter(f => /^\d{2}-.+\.md$/.test(f)).sort();
  return files.map((file) => {
    const raw = fs.readFileSync(path.join(CONTENT_DIR, file), 'utf8');
    const { fm, body } = parseFrontmatter(raw);
    const rawDay = Number(fm.day || file.slice(0, 2));
    const day = (BATCH === 2 && rawDay > 30) ? rawDay - 30 : rawDay;
    return {
      day,
      rawDay,
      file,
      title: String(fm.title || '').trim(),
      slug: String(fm.slug || '').trim(),
      excerpt: String(fm.excerpt || '').trim(),
      seoTitle: String(fm.seoTitle || '').trim(),
      seoDescription: String(fm.seoDescription || '').trim(),
      tags: Array.isArray(fm.tags) ? fm.tags : [],
      content: body.trim(),
    };
  }).sort((a, b) => a.day - b.day);
}

// India time (UTC+5:30). Day 1 = today in IST, at 10:00 IST.
function istParts(date = new Date()) {
  const fmt = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false });
  const parts = Object.fromEntries(fmt.formatToParts(date).map(p => [p.type, p.value]));
  return { year: Number(parts.year), month: Number(parts.month), day: Number(parts.day), hour: Number(parts.hour === '24' ? '0' : parts.hour), minute: Number(parts.minute) };
}

function istToUtcIso(year, month, day, hour, minute) {
  // IST is UTC+5:30. Convert IST wall time to UTC by subtracting 5h30m.
  const utcMs = Date.UTC(year, month - 1, day, hour, minute, 0) - (5 * 60 + 30) * 60 * 1000;
  return new Date(utcMs).toISOString();
}

function addDays(year, month, day, n) {
  const d = new Date(Date.UTC(year, month - 1, day + n, 12, 0, 0)); // noon UTC to avoid DST edge (IST has no DST but safe)
  return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, day: d.getUTCDate() };
}

function fmtIst(year, month, day, hour, minute) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${year}-${pad(month)}-${pad(day)} ${pad(hour)}:${pad(minute)} IST`;
}

function buildPlan(posts, now = new Date(), startDayOffset = null) {
  const ist = istParts(now);
  const today10Passed = (ist.hour > 10) || (ist.hour === 10 && ist.minute > 0);
  const baseOffset = (startDayOffset !== null) ? startDayOffset : 0; // days after today for day 1 of this batch
  return posts.map((p) => {
    if (baseOffset === 0 && p.day === 1 && today10Passed) {
      return { ...p, action: 'publish-now', local: fmtIst(ist.year, ist.month, ist.day, ist.hour, ist.minute) + ' (publish now)', utc: now.toISOString() };
    }
    const dayOffset = baseOffset + (p.day - 1);
    const target = addDays(ist.year, ist.month, ist.day, dayOffset);
    const utc = istToUtcIso(target.year, target.month, target.day, 10, 0);
    return { ...p, action: 'schedule', local: fmtIst(target.year, target.month, target.day, 10, 0), utc };
  });
}

async function getLastScheduledDate(token) {
  // find the latest publishAt among scheduled or published posts
  let page = 1; let last = null;
  while (page <= 30) {
    const res = await apiFetch(token, 'GET', `/api/admin/blog?page=${page}`, null, { timeoutMs: 30000, retries: 1 });
    if (res.status !== 200) throw new Error(`List posts failed (${res.status})`);
    for (const p of (res.data.posts || [])) {
      const d = p.publishAt || p.publishedAt;
      if (!d) continue;
      if (!last || new Date(d) > new Date(last)) last = d;
    }
    if (page >= (res.data.totalPages || 1)) break;
    page++;
  }
  return last;
}

async function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }

async function apiFetch(token, method, urlPath, body, { timeoutMs = 30000, retries = 1 } = {}) {
  let lastErr;
  for (let attempt = 0; attempt <= retries; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const headers = { 'Content-Type': 'application/json' };
      if (token) headers.Authorization = `Bearer ${token}`;
      const res = await fetch(`${API_URL}${urlPath}`, { method, headers, body: body ? JSON.stringify(body) : undefined, signal: controller.signal });
      const text = await res.text();
      let data; try { data = JSON.parse(text); } catch { data = { raw: text }; }
      clearTimeout(timer);
      return { status: res.status, data };
    } catch (err) {
      clearTimeout(timer);
      lastErr = err;
      if (attempt < retries) {
        console.log(`  network error, retrying in 5s... (${err.message})`);
        await sleep(5000);
      }
    }
  }
  throw lastErr;
}

async function login() {
  // Same as admin web app: POST /api/auth/login { email, password } -> { token, user }
  const res = await apiFetch(null, 'POST', '/api/auth/login', { email: ADMIN_EMAIL, password: ADMIN_PASSWORD }, { timeoutMs: 90000, retries: 1 });
  if (res.status !== 200 || !res.data.token) {
    fail(`Login failed (status ${res.status}). Check BLOG_API_URL/ADMIN_EMAIL/ADMIN_PASSWORD.`);
  }
  return res.data.token;
}

async function findPostBySlug(token, slug) {
  // search by title/slug via admin list q param and also scan pages
  let page = 1;
  while (page <= 20) {
    const res = await apiFetch(token, 'GET', `/api/admin/blog?page=${page}&q=${encodeURIComponent(slug)}`, null, { timeoutMs: 30000, retries: 1 });
    if (res.status !== 200) throw new Error(`List posts failed (${res.status})`);
    const found = (res.data.posts || []).find(p => p.slug === slug);
    if (found) return found;
    if (page >= (res.data.totalPages || 1)) break;
    page++;
  }
  // fallback full scan by slug match
  page = 1;
  while (page <= 20) {
    const res = await apiFetch(token, 'GET', `/api/admin/blog?page=${page}`, null, { timeoutMs: 30000, retries: 1 });
    if (res.status !== 200) throw new Error(`List posts failed (${res.status})`);
    const found = (res.data.posts || []).find(p => p.slug === slug);
    if (found) return found;
    if (page >= (res.data.totalPages || 1)) break;
    page++;
  }
  return null;
}

function printPlan(plan) {
  const rows = [['Day','Local time','UTC time','Action','Slug','Title']];
  for (const p of plan) rows.push([String(p.day), p.local, p.utc, p.action, p.slug, p.title]);
  const widths = rows[0].map((_, i) => Math.max(...rows.map(r => (r[i] || '').length)));
  for (const r of rows) console.log(r.map((c, i) => (c || '').padEnd(widths[i])).join('  '));
}

async function main() {
  const posts = loadPosts();
  const expected = BATCH === 2 ? 60 : 30;
  if (posts.length !== expected) console.log(`Warning: expected ${expected} posts, found ${posts.length}.`);
  let startOffset = null;
  if (CONTINUE_AFTER_LAST) {
    console.log('Finding last scheduled/published post...');
    const token = await login();
    const last = await getLastScheduledDate(token);
    if (!last) { console.log('No existing scheduled/published post found; starting from today.'); startOffset = 0; }
    else {
      const lastDate = new Date(last);
      const ist = istParts(lastDate);
      const today = istParts(new Date());
      // start the day after the last scheduled date
      const lastUtcMid = Date.UTC(ist.year, ist.month-1, ist.day);
      const todayUtcMid = Date.UTC(today.year, today.month-1, today.day);
      const diffDays = Math.round((lastUtcMid - todayUtcMid) / 86400000);
      startOffset = diffDays + 1; // day after last
      if (startOffset < 0) startOffset = 0;
      console.log(`Last scheduled/published: ${last} (IST ${fmtIst(ist.year,ist.month,ist.day,10,0)}). Continuing from offset +${startOffset} day(s).`);
    }
    // store token for reuse by logging in again later is avoided; we'll login again below (simple)
    global.__batch2Token = token;
  }
  let plan = buildPlan(posts, new Date(), startOffset);
  if (ONLY_DAY !== null) {
    const needle = (BATCH === 2 && ONLY_DAY > 30) ? ONLY_DAY - 30 : ONLY_DAY;
    plan = plan.filter(p => p.day === needle);
  }

  console.log(DRY_RUN ? 'DRY RUN (no changes will be made)\n' : UNSCHEDULE_ALL ? 'UNSCHEDULE ALL (matched by slug)\n' : 'SCHEDULE PLAN\n');
  printPlan(plan);
  console.log('');
  if (DRY_RUN) return;

  console.log('Logging in...');
  const token = global.__batch2Token || await login();
  console.log('Logged in.\n');

  const summary = { created: 0, scheduled: 0, published: 0, skipped: 0, unscheduled: 0, failed: 0 };

  for (const item of plan) {
    const label = `Day ${item.day} (${item.slug})`;
    try {
      const existing = await findPostBySlug(token, item.slug);

      if (UNSCHEDULE_ALL) {
        if (!existing) { console.log(`${label}: not found, skipped`); summary.skipped++; continue; }
        const res = await apiFetch(token, 'POST', `/api/admin/blog/${existing.id}/unpublish`, {}, { timeoutMs: 30000, retries: 1 });
        if (res.status === 200) { console.log(`${label}: moved to draft`); summary.unscheduled++; }
        else { console.log(`${label}: unpublish failed (${res.status}) ${res.data?.error || ''}`); summary.failed++; }
        continue;
      }

      if (existing) {
        console.log(`${label}: already exists, skipped`);
        summary.skipped++;
        continue;
      }

      const createRes = await apiFetch(token, 'POST', '/api/admin/blog', {
        title: item.title,
        slug: item.slug,
        excerpt: item.excerpt,
        content: item.content,
        coverImageUrl: '',
        coverImageAlt: '',
        tags: item.tags,
        seoTitle: item.seoTitle,
        seoDescription: item.seoDescription,
      }, { timeoutMs: 90000, retries: 1 });

      if (createRes.status !== 201) {
        console.log(`${label}: create failed (${createRes.status}) ${createRes.data?.error || ''}`);
        summary.failed++;
        continue;
      }
      summary.created++;
      const postId = createRes.data.post.id;

      if (item.action === 'publish-now') {
        const pub = await apiFetch(token, 'POST', `/api/admin/blog/${postId}/publish`, {}, { timeoutMs: 30000, retries: 1 });
        if (pub.status === 200) { console.log(`${label}: created and published now`); summary.published++; }
        else { console.log(`${label}: created but publish failed (${pub.status}) ${pub.data?.error || ''}`); summary.failed++; }
      } else {
        const sched = await apiFetch(token, 'POST', `/api/admin/blog/${postId}/schedule`, { publishAt: item.utc }, { timeoutMs: 30000, retries: 1 });
        if (sched.status === 200) { console.log(`${label}: created and scheduled for ${item.local}`); summary.scheduled++; }
        else { console.log(`${label}: created but schedule failed (${sched.status}) ${sched.data?.error || ''}`); summary.failed++; }
      }
    } catch (err) {
      console.log(`${label}: ERROR ${err.message}`);
      summary.failed++;
    }
  }

  console.log('\nSummary:');
  for (const [k, v] of Object.entries(summary)) console.log(`  ${k}: ${v}`);
}

main().catch((err) => { console.error(err.message); process.exit(1); });
