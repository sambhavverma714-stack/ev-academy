const express = require('express');
const crypto = require('crypto');
const db = require('../db');
const { authRequired, adminOnly } = require('../middleware/auth');
const { rateLimit } = require('../middleware/rateLimit');
const { sendMail } = require('../mailer');

const router = express.Router();

function nowIso() { return new Date().toISOString(); }
function makeId(prefix) { return prefix + '-' + crypto.randomBytes(4).toString('hex'); }
function clean(v, max=500) { return String(v ?? '').trim().slice(0, max); }
function isEmail(v) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(v||'').trim()); }

function safeEqual(a, b) {
  const aa = Buffer.from(String(a || ''));
  const bb = Buffer.from(String(b || ''));
  if (aa.length !== bb.length) return false;
  return crypto.timingSafeEqual(aa, bb);
}

function istDateKey(date = new Date()) {
  const fmt = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' });
  return fmt.format(date); // YYYY-MM-DD
}
function istParts(date = new Date()) {
  const fmt = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' });
  const parts = Object.fromEntries(fmt.formatToParts(date).map(p => [p.type, p.value]));
  return { year: Number(parts.year), month: Number(parts.month), day: Number(parts.day) };
}
function addDaysKey(dateKey, days) {
  const [y,m,d] = dateKey.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m-1, d + days, 12, 0, 0));
  return dt.toISOString().slice(0,10);
}
function keyFromIso(iso) {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return istDateKey(d);
}
function inRange(key, start, end) { return key && key >= start && key <= end; }
function daysBetween(start, end) {
  const out = [];
  let cur = start;
  while (cur <= end) { out.push(cur); cur = addDaysKey(cur, 1); if (out.length > 370) break; }
  return out;
}

function maskEmail(email) {
  const e = String(email || '');
  const [name, domain] = e.split('@');
  if (!domain) return '***';
  const n = name || '';
  const head = n.slice(0, 1);
  return `${head}***@${domain}`;
}
function maskName(name) {
  const n = String(name || '').trim();
  if (!n) return 'Student';
  return n.split(/\s+/)[0];
}

function summarizeRange(data, start, end) {
  const users = (data.users || []).filter(u => u.role !== 'admin' && !['editor','hr','support'].includes(u.role));
  const regs = users.filter(u => inRange(keyFromIso(u.createdAt), start, end));
  const payments = (data.payments || []).filter(p => p.status === 'paid' && inRange(keyFromIso(p.paidAt || p.createdAt), start, end));
  const certs = (data.certificates || []).filter(c => !c.revoked && inRange(keyFromIso(c.issuedAt), start, end));
  const enquiries = (data.enquiries || data.messages || []).filter(e => inRange(keyFromIso(e.createdAt), start, end));
  const feedback = (data.feedback || []).filter(f => inRange(keyFromIso(f.createdAt), start, end));

  const bySource = {};
  const byChannel = { web: 0, mobile_app: 0, unknown: 0 };
  for (const u of regs) {
    const a = u.acquisition || {};
    const source = a.source || 'unknown';
    const medium = a.medium || 'unknown';
    const key = `${source} / ${medium}`;
    bySource[key] = (bySource[key] || 0) + 1;
    const ch = a.channel === 'mobile_app' ? 'mobile_app' : (a.channel === 'web' ? 'web' : 'unknown');
    byChannel[ch] = (byChannel[ch] || 0) + 1;
  }

  const revenue = payments.reduce((sum, p) => sum + (Number(p.amount) || 0), 0);
  const avgRating = feedback.length ? (feedback.reduce((s,f)=>s+(Number(f.rating)||0),0) / feedback.length) : null;

  return {
    start, end,
    registrations: regs.length,
    enrolments: payments.length,
    paidOrders: payments.length,
    revenue,
    certificatesIssued: certs.length,
    enquiries: enquiries.length,
    feedbackCount: feedback.length,
    feedbackAverageRating: avgRating ? Number(avgRating.toFixed(2)) : null,
    bySource,
    byChannel,
  };
}

// ---------- Public status ----------
router.get('/status', (req, res) => {
  let dbOk = false;
  try { db.read(); dbOk = true; } catch { dbOk = false; }
  res.set('Cache-Control', 'public, max-age=30');
  res.json({ status: 'ok', time: nowIso(), db: dbOk ? 'ok' : 'error', version: process.env.RENDER_GIT_COMMIT || process.env.VERCEL_GIT_COMMIT_SHA || null });
});

// ---------- Public feedback ----------
router.post('/feedback', rateLimit({ windowMs: 15 * 60 * 1000, max: 20 }), async (req, res) => {
  const body = req.body || {};
  if (String(body.website || '').trim()) return res.json({ ok: true }); // honeypot
  const rating = Number(body.rating);
  const category = ['programme','website','support','app','other'].includes(String(body.category)) ? String(body.category) : 'other';
  const message = clean(body.message, 1000);
  const pagePath = clean(body.pagePath, 200);
  const programmeId = clean(body.programmeId, 100);
  const email = clean(body.email, 120).toLowerCase();
  const emailConsent = body.emailConsent === true;
  const errors = {};
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) errors.rating = 'Rating must be 1 to 5.';
  if (email && !isEmail(email)) errors.email = 'Invalid email.';
  if (email && !emailConsent) errors.emailConsent = 'Consent is required to store email.';
  if (Object.keys(errors).length) return res.status(400).json({ error: 'Please fix the highlighted fields.', errors });

  const data = db.read();
  data.feedback = data.feedback || [];
  data.feedback.unshift({
    id: makeId('fb'),
    createdAt: nowIso(),
    updatedAt: nowIso(),
    rating,
    category,
    message,
    pagePath,
    programmeId: programmeId || '',
    email: (email && emailConsent) ? email : '',
    emailConsent: !!(email && emailConsent),
    status: 'new',
    notes: '',
  });
  if (data.feedback.length > 2000) data.feedback.length = 2000;
  db.write(data);

  try {
    const notify = process.env.NOTIFY_EMAIL;
    if (notify && rating <= 2) {
      await sendMail({ to: notify, subject: `[EV Academy] Low feedback rating (${rating}/5)`, text: `Rating: ${rating}/5\nCategory: ${category}\nPage: ${pagePath || '-'}\n\n${message || '(no message)'}` });
    }
  } catch (err) { console.warn('[feedback] notify failed:', err.message); }

  res.status(201).json({ ok: true });
});

// ---------- Public client errors ----------
router.post('/client-errors', rateLimit({ windowMs: 15 * 60 * 1000, max: 30 }), (req, res) => {
  const body = req.body || {};
  const message = clean(body.message, 500);
  const route = clean(body.route, 200).split('?')[0].split('#')[0];
  const digest = clean(body.digest, 120);
  const browser = clean(body.browser, 120);
  if (!message && !digest) return res.status(400).json({ error: 'Missing error details.' });
  const fingerprint = crypto.createHash('sha1').update(`${route}|${message}|${digest}`).digest('hex').slice(0, 16);

  const data = db.read();
  data.clientErrors = data.clientErrors || [];
  const existing = data.clientErrors.find(e => e.fingerprint === fingerprint);
  if (existing) {
    existing.count = (existing.count || 1) + 1;
    existing.lastSeen = nowIso();
    existing.browser = browser || existing.browser;
  } else {
    data.clientErrors.unshift({ id: makeId('cerr'), fingerprint, createdAt: nowIso(), lastSeen: nowIso(), count: 1, message, route, digest, browser, resolved: false });
  }
  if (data.clientErrors.length > 500) data.clientErrors.length = 500;
  db.write(data);
  res.status(201).json({ ok: true });
});

// ---------- GA4 Data API (optional) ----------
function getGa4Config() {
  const propertyId = String(process.env.GA4_PROPERTY_ID || '').trim();
  const raw = String(process.env.GA4_SERVICE_ACCOUNT_JSON || '').trim();
  if (!propertyId || !raw) return null;
  let creds = null;
  try { creds = JSON.parse(raw); } catch {
    try { creds = JSON.parse(Buffer.from(raw, 'base64').toString('utf8')); } catch { creds = null; }
  }
  if (!creds || !creds.client_email || !creds.private_key) return null;
  return { propertyId, clientEmail: creds.client_email, privateKey: creds.private_key };
}

function base64url(input) {
  const buf = Buffer.isBuffer(input) ? input : Buffer.from(input);
  return buf.toString('base64').replace(/=/g,'').replace(/\+/g,'-').replace(/\//g,'_');
}

async function getGoogleAccessToken({ clientEmail, privateKey }) {
  const now = Math.floor(Date.now() / 1000);
  const header = { alg: 'RS256', typ: 'JWT' };
  const payload = { iss: clientEmail, scope: 'https://www.googleapis.com/auth/analytics.readonly', aud: 'https://oauth2.googleapis.com/token', iat: now, exp: now + 3600 };
  const unsigned = `${base64url(JSON.stringify(header))}.${base64url(JSON.stringify(payload))}`;
  const sign = crypto.createSign('RSA-SHA256');
  sign.update(unsigned);
  sign.end();
  const signature = sign.sign(privateKey);
  const jwt = `${unsigned}.${base64url(signature)}`;
  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: jwt }),
  });
  const json = await res.json();
  if (!res.ok || !json.access_token) throw new Error(json.error_description || json.error || 'Token error');
  return json.access_token;
}

async function runGa4Report(propertyId, token, body) {
  const res = await fetch(`https://analyticsdata.googleapis.com/v1beta/properties/${encodeURIComponent(propertyId)}:runReport`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json.error?.message || 'GA4 API error');
  return json;
}

router.get('/admin/analytics/ga4', authRequired, adminOnly, async (req, res) => {
  const config = getGa4Config();
  if (!config) return res.json({ configured: false });
  try {
    const token = await getGoogleAccessToken(config);
    const end = clean(req.query.end, 20) || istDateKey();
    const start = clean(req.query.start, 20) || addDaysKey(end, -29);
    // GA uses YYYY-MM-DD
    const [overview, topPages, sources] = await Promise.all([
      runGa4Report(config.propertyId, token, {
        dateRanges: [{ startDate: start, endDate: end }],
        metrics: [{ name: 'activeUsers' }, { name: 'newUsers' }, { name: 'sessions' }, { name: 'engagedSessions' }, { name: 'averageSessionDuration' }, { name: 'keyEvents' }]
      }),
      runGa4Report(config.propertyId, token, {
        dateRanges: [{ startDate: start, endDate: end }],
        dimensions: [{ name: 'pagePath' }],
        metrics: [{ name: 'screenPageViews' }, { name: 'activeUsers' }],
        orderBys: [{ metric: { metricName: 'screenPageViews' }, desc: true }],
        limit: 10,
      }),
      runGa4Report(config.propertyId, token, {
        dateRanges: [{ startDate: start, endDate: end }],
        dimensions: [{ name: 'sessionSourceMedium' }],
        metrics: [{ name: 'sessions' }, { name: 'activeUsers' }],
        orderBys: [{ metric: { metricName: 'sessions' }, desc: true }],
        limit: 10,
      }),
    ]);
    const row = overview.rows?.[0]?.metricValues || [];
    const metric = (i) => Number(row[i]?.value || 0);
    res.json({
      configured: true,
      range: { start, end },
      metrics: {
        activeUsers: metric(0),
        newUsers: metric(1),
        sessions: metric(2),
        engagedSessions: metric(3),
        averageSessionDuration: metric(4),
        keyEvents: metric(5),
      },
      topPages: (topPages.rows || []).map(r => ({ page: r.dimensionValues?.[0]?.value || '', views: Number(r.metricValues?.[0]?.value || 0), activeUsers: Number(r.metricValues?.[1]?.value || 0) })),
      topSources: (sources.rows || []).map(r => ({ sourceMedium: r.dimensionValues?.[0]?.value || '', sessions: Number(r.metricValues?.[0]?.value || 0), activeUsers: Number(r.metricValues?.[1]?.value || 0) })),
    });
  } catch (err) {
    console.error('[ga4] error:', err.message);
    res.json({ configured: true, error: 'GA4 data could not be loaded. Check the property ID, service account access, and API permissions.' });
  }
});

// ---------- Admin: analytics overview ----------
router.get('/admin/analytics/overview', authRequired, adminOnly, (req, res) => {
  const data = db.read();
  const end = clean(req.query.end, 20) || istDateKey();
  const start = clean(req.query.start, 20) || addDaysKey(end, -29);
  const summary = summarizeRange(data, start, end);

  // previous period
  const days = Math.max(1, Math.round((new Date(end) - new Date(start)) / 86400000) + 1);
  const prevEnd = addDaysKey(start, -1);
  const prevStart = addDaysKey(prevEnd, -(days - 1));
  const prev = summarizeRange(data, prevStart, prevEnd);

  const dayKeys = daysBetween(start, end);
  const regsByDay = {}; const revByDay = {};
  for (const k of dayKeys) { regsByDay[k] = 0; revByDay[k] = 0; }
  for (const u of (data.users || [])) {
    if (u.role === 'admin' || ['editor','hr','support'].includes(u.role)) continue;
    const k = keyFromIso(u.createdAt); if (inRange(k,start,end)) regsByDay[k] = (regsByDay[k]||0)+1;
  }
  for (const p of (data.payments || [])) {
    if (p.status !== 'paid') continue;
    const k = keyFromIso(p.paidAt || p.createdAt); if (inRange(k,start,end)) revByDay[k] = (revByDay[k]||0) + (Number(p.amount)||0);
  }

  // funnel
  const registered = summary.registrations;
  const paid = summary.paidOrders;
  const certificateIssued = summary.certificatesIssued;
  const funnel = [
    { label: 'Registered', count: registered },
    { label: 'Paid', count: paid, conversionFromPrevious: registered ? Number(((paid/registered)*100).toFixed(1)) : null },
    { label: 'Certificate issued', count: certificateIssued, conversionFromPrevious: paid ? Number(((certificateIssued/paid)*100).toFixed(1)) : null },
  ];

  // top programmes
  const byCourse = {};
  for (const p of (data.payments || [])) {
    if (p.status !== 'paid') continue;
    const k = keyFromIso(p.paidAt || p.createdAt);
    if (!inRange(k,start,end)) continue;
    const id = p.courseId || 'unknown';
    byCourse[id] = byCourse[id] || { courseId: id, courseTitle: (data.courses||[]).find(c=>c.id===id)?.title || id, enrolments: 0, revenue: 0 };
    byCourse[id].enrolments += 1;
    byCourse[id].revenue += Number(p.amount) || 0;
  }
  const topProgrammes = Object.values(byCourse).sort((a,b)=>b.revenue-a.revenue || b.enrolments-a.enrolments).slice(0,10);

  const latestRegistrations = (data.users || []).filter(u => u.role !== 'admin' && !['editor','hr','support'].includes(u.role))
    .sort((a,b)=>String(b.createdAt||'').localeCompare(String(a.createdAt||''))).slice(0,10)
    .map(u => ({ createdAt: u.createdAt, name: maskName(u.name), email: maskEmail(u.email), source: u.acquisition?.source || 'unknown', channel: u.acquisition?.channel || 'unknown' }));

  const latestPayments = (data.payments || []).filter(p=>p.status==='paid')
    .sort((a,b)=>String(b.paidAt||b.createdAt||'').localeCompare(String(a.paidAt||a.createdAt||''))).slice(0,10)
    .map(p => ({ createdAt: p.paidAt || p.createdAt, courseTitle: (data.courses||[]).find(c=>c.id===p.courseId)?.title || p.courseId, amount: p.amount, method: p.method }));

  const latestFeedback = (data.feedback || []).slice(0,10).map(f => ({ createdAt: f.createdAt, rating: f.rating, category: f.category, message: clean(f.message, 160), status: f.status }));

  res.json({
    range: { start, end, prevStart, prevEnd },
    summary,
    previous: prev,
    series: { registrationsByDay: dayKeys.map(k=>({ date:k, value: regsByDay[k]||0 })), revenueByDay: dayKeys.map(k=>({ date:k, value: revByDay[k]||0 })) },
    funnel,
    topProgrammes,
    latestRegistrations,
    latestPayments,
    latestFeedback,
  });
});

// ---------- Admin: feedback ----------
router.get('/admin/analytics/feedback', authRequired, adminOnly, (req, res) => {
  const data = db.read();
  const status = clean(req.query.status, 20);
  let items = [...(data.feedback || [])];
  if (status) items = items.filter(f => f.status === status);
  res.json({ items });
});
router.patch('/admin/analytics/feedback/:id', authRequired, adminOnly, (req, res) => {
  const data = db.read();
  const idx = (data.feedback || []).findIndex(f => f.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Not found' });
  const f = data.feedback[idx];
  const status = ['new','reviewed','archived'].includes(req.body?.status) ? req.body.status : f.status;
  const notes = clean(req.body?.notes ?? f.notes, 2000);
  data.feedback[idx] = { ...f, status, notes, updatedAt: nowIso() };
  db.write(data);
  res.json({ item: data.feedback[idx] });
});

// ---------- Admin: errors ----------
router.get('/admin/analytics/errors', authRequired, adminOnly, (req, res) => {
  const data = db.read();
  res.json({ items: [...(data.errorLogs||[]), ...(data.clientErrors||[]).map(e=>({ ...e, source:'client' }))].sort((a,b)=>String(b.lastSeen||b.createdAt||'').localeCompare(String(a.lastSeen||a.createdAt||''))).slice(0,200) });
});
router.patch('/admin/analytics/errors/:id', authRequired, adminOnly, (req, res) => {
  const data = db.read();
  let item = (data.errorLogs||[]).find(e=>e.id===req.params.id);
  let col = 'errorLogs';
  if (!item) { item = (data.clientErrors||[]).find(e=>e.id===req.params.id); col = 'clientErrors'; }
  if (!item) return res.status(404).json({ error: 'Not found' });
  item.resolved = req.body?.resolved === true;
  item.updatedAt = nowIso();
  db.write(data);
  res.json({ item });
});

// ---------- Daily reports ----------
function blogQueueSummary(data) {
  const now = new Date();
  const scheduled = (data.posts || []).filter(p => p.status === 'scheduled' && p.publishAt).sort((a,b)=>new Date(a.publishAt)-new Date(b.publishAt));
  const last = scheduled[scheduled.length - 1] || null;
  const daysRemaining = last ? Math.max(0, Math.ceil((new Date(last.publishAt) - now) / 86400000)) : 0;
  return { scheduledCount: scheduled.length, lastScheduledAt: last?.publishAt || null, daysRemaining, warning: daysRemaining < 7 };
}

function computeDailyReport(data, dateKey) {
  const summary = summarizeRange(data, dateKey, dateKey);
  const prev = summarizeRange(data, addDaysKey(dateKey,-1), addDaysKey(dateKey,-1));
  return { date: dateKey, ...summary, previousDay: prev, blogQueue: blogQueueSummary(data), generatedAt: nowIso() };
}

router.get('/admin/analytics/daily-reports', authRequired, adminOnly, (req, res) => {
  const data = db.read();
  const items = [...(data.dailyReports||[])].sort((a,b)=>String(b.date||'').localeCompare(String(a.date||''))).slice(0,90);
  res.json({ items });
});

async function runReport(dateKey) {
  const data = db.read();
  data.dailyReports = data.dailyReports || [];
  const report = computeDailyReport(data, dateKey);
  const idx = data.dailyReports.findIndex(r => r.date === dateKey);
  if (idx >= 0) data.dailyReports[idx] = { ...data.dailyReports[idx], ...report, id: data.dailyReports[idx].id };
  else data.dailyReports.unshift({ id: makeId('dr'), ...report });
  db.write(data);
  return report;
}

router.post('/admin/analytics/daily-reports/run', authRequired, adminOnly, async (req, res) => {
  const date = clean(req.body?.date, 20) || addDaysKey(istDateKey(), -1);
  const report = await runReport(date);
  res.json({ report });
});

// Blog queue status (cron-secret protected) for GitHub Actions monitoring
router.get('/reports/blog-queue', rateLimit({ windowMs: 15 * 60 * 1000, max: 30 }), (req, res) => {
  const secret = process.env.REPORT_CRON_SECRET || '';
  const provided = String(req.headers['x-cron-secret'] || '');
  if (!secret || !safeEqual(secret, provided)) return res.status(401).json({ error: 'Unauthorized' });
  const data = db.read();
  const now = new Date();
  const scheduled = (data.posts || [])
    .filter(p => p.status === 'scheduled' && p.publishAt)
    .map(p => ({ slug: p.slug, title: p.title, publishAt: p.publishAt }))
    .sort((a,b) => new Date(a.publishAt) - new Date(b.publishAt));
  const last = scheduled[scheduled.length - 1] || null;
  const daysRemaining = last ? Math.max(0, Math.ceil((new Date(last.publishAt) - now) / 86400000)) : 0;
  res.json({ scheduledCount: scheduled.length, nextScheduledAt: scheduled[0]?.publishAt || null, lastScheduledAt: last?.publishAt || null, daysRemaining, warning: daysRemaining < 7 });
});

router.post('/reports/daily/run', rateLimit({ windowMs: 15 * 60 * 1000, max: 20 }), async (req, res) => {
  const secret = process.env.REPORT_CRON_SECRET || '';
  const provided = String(req.headers['x-cron-secret'] || '');
  if (!secret || !safeEqual(secret, provided)) return res.status(401).json({ error: 'Unauthorized' });
  const date = clean(req.body?.date, 20) || addDaysKey(istDateKey(), -1);
  const report = await runReport(date);

  const recipients = String(process.env.REPORT_RECIPIENTS || '').split(',').map(s=>s.trim()).filter(Boolean);
  if (recipients.length) {
    const q = report.blogQueue || {};
    const text = `EV Academy daily report (${report.date})\nRegistrations: ${report.registrations}\nPaid orders: ${report.paidOrders}\nRevenue: INR ${report.revenue}\nCertificates: ${report.certificatesIssued}\nEnquiries: ${report.enquiries}\nFeedback: ${report.feedbackCount} (avg ${report.feedbackAverageRating ?? '-'})\nBlog queue: ${q.scheduledCount ?? 0} scheduled, ${q.daysRemaining ?? 0} day(s) remaining${q.warning ? ' (LOW - add more posts)' : ''}`;
    for (const to of recipients) {
      try { await sendMail({ to, subject: `EV Academy daily report ${report.date}`, text, html: `<pre style="font-family:Arial,sans-serif">${text.replace(/</g,'&lt;')}</pre>` }); } catch {}
    }
  }
  res.json({ ok: true, report });
});

// Backup status (cron-secret protected). Stores only metadata, no backup data.
router.post('/reports/backup/status', rateLimit({ windowMs: 15 * 60 * 1000, max: 30 }), (req, res) => {
  const secret = process.env.REPORT_CRON_SECRET || '';
  const provided = String(req.headers['x-cron-secret'] || '');
  if (!secret || !safeEqual(secret, provided)) return res.status(401).json({ error: 'Unauthorized' });
  const body = req.body && typeof req.body === 'object' ? req.body : {};
  const status = {
    ok: body.ok !== false,
    at: new Date().toISOString(),
    file: clean(body.file, 200),
    encryptedBytes: Number(body.encryptedBytes) || 0,
    totalDocuments: Number(body.totalDocuments) || 0,
    collections: body.collections && typeof body.collections === 'object' ? Object.fromEntries(Object.entries(body.collections).slice(0, 50).map(([k,v]) => [clean(k,60), Number(v)||0])) : {},
    checksumSha256: clean(body.checksumSha256, 120),
    note: clean(body.note, 300),
  };
  const data = db.read();
  data.systemStatus = data.systemStatus && typeof data.systemStatus === 'object' ? data.systemStatus : {};
  data.systemStatus.lastBackup = status;
  db.write(data);
  res.json({ ok: true, status });
});

// Admin system status (admin only). Secrets are booleans only.
router.get('/admin/system', authRequired, adminOnly, async (req, res) => {
  const data = db.read();
  const now = Date.now();
  const mem = process.memoryUsage();
  const startedAt = new Date(now - Math.round(process.uptime() * 1000)).toISOString();

  // DB connectivity/latency (Mongo or JSON-store)
  let dbStatus = { mode: process.env.MONGODB_URI ? 'mongodb' : 'json-file', ok: true, latencyMs: 0 };
  const t0 = Date.now();
  try {
    // read is in-memory; for mongo mode also ping mongoose connection if available
    db.read();
    if (process.env.MONGODB_URI) {
      try {
        const mongoose = require('mongoose');
        if (mongoose.connection && mongoose.connection.db) {
          await mongoose.connection.db.admin().ping();
        }
      } catch (e) {
        dbStatus.ok = false;
        dbStatus.error = 'ping failed';
      }
    }
    dbStatus.latencyMs = Date.now() - t0;
  } catch (e) {
    dbStatus = { mode: process.env.MONGODB_URI ? 'mongodb' : 'json-file', ok: false, latencyMs: Date.now() - t0 };
  }

  const lastBackup = (data.systemStatus && data.systemStatus.lastBackup) || null;
  const backupAgeHours = lastBackup?.at ? (now - new Date(lastBackup.at).getTime()) / 3600000 : null;
  const dailyReports = Array.isArray(data.dailyReports) ? data.dailyReports : [];
  const lastDailyReport = dailyReports.slice().sort((a,b)=>String(b.date||'').localeCompare(String(a.date||'')))[0] || null;

  const errLogs = Array.isArray(data.errorLogs) ? data.errorLogs : [];
  const unresolvedErrors = errLogs.filter(e => !e.resolved).length;
  const last24hErrors = errLogs.filter(e => new Date(e.lastSeen || e.createdAt || 0).getTime() >= now - 86400000)
    .reduce((s,e)=>s + (Number(e.count)||1), 0);

  const posts = Array.isArray(data.posts) ? data.posts : [];
  const scheduledPosts = posts.filter(p => p.status === 'scheduled' && p.publishAt).sort((a,b)=>new Date(a.publishAt)-new Date(b.publishAt));
  const lastScheduled = scheduledPosts[scheduledPosts.length - 1] || null;
  const blogQueue = {
    scheduledCount: scheduledPosts.length,
    nextScheduledAt: scheduledPosts[0]?.publishAt || null,
    lastScheduledAt: lastScheduled?.publishAt || null,
    daysRemaining: lastScheduled ? Math.max(0, Math.ceil((new Date(lastScheduled.publishAt) - now) / 86400000)) : 0,
  };

  res.json({
    ok: true,
    time: new Date().toISOString(),
    app: {
      name: 'ev-academy-api',
      version: process.env.npm_package_version || '1.0.0',
      commit: process.env.RENDER_GIT_COMMIT || process.env.GIT_COMMIT_SHA || process.env.VERCEL_GIT_COMMIT_SHA || null,
      node: process.version,
      env: process.env.NODE_ENV || 'development',
      pid: process.pid,
      startedAt,
      uptimeSeconds: Math.round(process.uptime()),
    },
    memory: { rss: mem.rss, heapUsed: mem.heapUsed, heapTotal: mem.heapTotal },
    db: dbStatus,
    backup: { lastBackup, ageHours: backupAgeHours, warning: backupAgeHours === null ? true : backupAgeHours > 36 },
    reports: { lastDailyReport: lastDailyReport ? { date: lastDailyReport.date, generatedAt: lastDailyReport.generatedAt || null } : null },
    errors: { unresolved: unresolvedErrors, last24hCount: last24hErrors, totalTracked: errLogs.length },
    blogQueue,
    integrations: {
      mongodb: !!process.env.MONGODB_URI,
      jwtSecret: !!process.env.JWT_SECRET,
      certSecret: !!process.env.CERT_SECRET,
      corsOrigin: !!process.env.CORS_ORIGIN,
      appUrl: !!process.env.APP_URL,
      resend: !!process.env.RESEND_API_KEY,
      brevo: !!process.env.BREVO_API_KEY,
      mailFrom: !!process.env.MAIL_FROM_EMAIL,
      razorpay: !!(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET),
      razorpayWebhookSecret: !!process.env.RAZORPAY_WEBHOOK_SECRET,
      cloudinary: !!(process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_API_KEY && process.env.CLOUDINARY_API_SECRET),
      ga4MeasurementIdConfigured: !!process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID || !!process.env.GA4_PROPERTY_ID,
      ga4PropertyId: !!process.env.GA4_PROPERTY_ID,
      ga4ServiceAccount: !!process.env.GA4_SERVICE_ACCOUNT_JSON,
      reportCronSecret: !!process.env.REPORT_CRON_SECRET,
      revalidateSecret: !!process.env.REVALIDATE_SECRET,
      frontendUrl: !!process.env.FRONTEND_URL,
      backupPassphrase: !!process.env.BACKUP_PASSPHRASE,
    },
    ssl: (data.systemStatus && data.systemStatus.ssl) || null,
  });
});

// Store SSL check status (cron-secret protected) so admin System page can show it.
router.post('/reports/ssl/status', rateLimit({ windowMs: 15 * 60 * 1000, max: 30 }), (req, res) => {
  const secret = process.env.REPORT_CRON_SECRET || '';
  const provided = String(req.headers['x-cron-secret'] || '');
  if (!secret || !safeEqual(secret, provided)) return res.status(401).json({ error: 'Unauthorized' });
  const body = req.body && typeof req.body === 'object' ? req.body : {};
  const data = db.read();
  data.systemStatus = data.systemStatus && typeof data.systemStatus === 'object' ? data.systemStatus : {};
  data.systemStatus.ssl = { checkedAt: new Date().toISOString(), results: Array.isArray(body.results) ? body.results.slice(0, 10) : [], ok: body.ok !== false };
  db.write(data);
  res.json({ ok: true });
});

module.exports = router;
