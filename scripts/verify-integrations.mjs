#!/usr/bin/env node
/**
 * Verify EV Academy integrations (read-only by default).
 * Usage:
 *   API_URL=http://localhost:5050 SITE_URL=http://localhost:3000 node scripts/verify-integrations.mjs
 *   node scripts/verify-integrations.mjs --send-to you@example.com   (sends a real test email via configured provider)
 *   node scripts/verify-integrations.mjs --run-razorpay-order        (creates a 1 INR test order ONLY when RAZORPAY_KEY_ID is rzp_test_*)
 *
 * Never prints secrets.
 */
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);

function arg(name, fallback = null) { const i = process.argv.indexOf(`--${name}`); return i === -1 ? fallback : (process.argv[i+1] ?? fallback); }
function has(name) { return process.argv.includes(`--${name}`); }
const API_URL = (process.env.API_URL || 'http://localhost:5050').replace(/\/$/, '');
const SITE_URL = (process.env.SITE_URL || 'http://localhost:3000').replace(/\/$/, '');

const rows = [];
function row(name, ok, detail) { rows.push({ name, ok: !!ok, detail: String(detail ?? '') }); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name} — ${detail}`); }
function info(name, detail) { rows.push({ name, ok: true, detail: String(detail ?? '') }); console.log(`INFO  ${name} — ${detail}`); }

async function checkDb() {
  const uri = process.env.MONGODB_URI;
  if (!uri) { row('MongoDB URI set', false, 'MONGODB_URI not set'); return; }
  row('MongoDB URI set', true, 'set (value hidden)');
  try {
    const mongoose = await (async () => {
      for (const c of ['../backend/node_modules/mongoose', './backend/node_modules/mongoose', 'mongoose']) {
        try { return require(c); } catch {}
      }
      throw new Error('mongoose not found (run from repo root after backend npm install)');
    })();
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 8000 });
    await mongoose.connection.db.admin().ping();
    const collections = await mongoose.connection.db.listCollections().toArray();
    row('MongoDB connect + ping', true, `connected, ${collections.length} collections`);
    await mongoose.disconnect();
  } catch (e) { row('MongoDB connect + ping', false, e.message); }
}

async function checkMail() {
  const provider = process.env.BREVO_API_KEY ? 'brevo' : (process.env.RESEND_API_KEY ? 'resend' : null);
  row('Mail provider configured', !!provider, provider ? provider : 'none (RESEND_API_KEY/BREVO_API_KEY not set)');
  row('MAIL_FROM_EMAIL set', !!process.env.MAIL_FROM_EMAIL, process.env.MAIL_FROM_EMAIL ? 'set (value hidden)' : 'missing');
  const sendTo = arg('send-to');
  if (sendTo) {
    if (!provider || !process.env.MAIL_FROM_EMAIL) { row('Test email send', false, 'provider/from not configured'); return; }
    try {
      const fromEmail = process.env.MAIL_FROM_EMAIL;
      const fromName = process.env.MAIL_FROM_NAME || 'EV Academy';
      if (process.env.RESEND_API_KEY) {
        const r = await fetch('https://api.resend.com/emails', { method:'POST', headers:{ Authorization:`Bearer ${process.env.RESEND_API_KEY}`, 'content-type':'application/json' }, body: JSON.stringify({ from:`${fromName} <${fromEmail}>`, to:[sendTo], subject:'EV Academy integration test', text:'Integration test email.' }) });
        row('Test email send', r.ok, `resend status=${r.status}`);
      } else {
        const r = await fetch('https://api.brevo.com/v3/smtp/email', { method:'POST', headers:{ 'api-key':process.env.BREVO_API_KEY, 'content-type':'application/json' }, body: JSON.stringify({ sender:{ name: fromName, email: fromEmail }, to:[{ email: sendTo }], subject:'EV Academy integration test', textContent:'Integration test email.' }) });
        row('Test email send', r.ok, `brevo status=${r.status}`);
      }
    } catch (e) { row('Test email send', false, e.message); }
  } else {
    info('Test email send', 'skipped (pass --send-to you@example.com)');
  }
}

async function checkRazorpay() {
  const keyId = process.env.RAZORPAY_KEY_ID || '';
  const secret = process.env.RAZORPAY_KEY_SECRET || '';
  row('RAZORPAY_KEY_ID set', !!keyId, keyId ? (keyId.startsWith('rzp_test_') ? 'test key (rzp_test_***)' : keyId.startsWith('rzp_live_') ? 'LIVE key (rzp_live_***)' : 'set but unexpected prefix') : 'not set');
  row('RAZORPAY_KEY_SECRET set', !!secret, secret ? 'set (value hidden)' : 'not set');
  if (has('run-razorpay-order')) {
    if (!keyId.startsWith('rzp_test_') || !secret) { row('Razorpay test order', false, 'refused: requires rzp_test_ key id and secret'); return; }
    try {
      const auth = Buffer.from(`${keyId}:${secret}`).toString('base64');
      const resp = await fetch('https://api.razorpay.com/v1/orders', { method:'POST', headers:{ 'content-type':'application/json', Authorization:`Basic ${auth}` }, body: JSON.stringify({ amount: 100, currency:'INR', receipt: 'qa_verify_' + Date.now() }) });
      const data = await resp.json();
      row('Razorpay test order create', resp.ok && !!data.id, resp.ok ? `order created id=${data.id} amount=${data.amount}` : `status=${resp.status}`);
      if (resp.ok && data.id) {
        const r2 = await fetch(`https://api.razorpay.com/v1/orders/${data.id}`, { headers:{ Authorization:`Basic ${auth}` } });
        const d2 = await r2.json();
        row('Razorpay test order fetch', r2.ok && d2.id === data.id, `status=${r2.status}`);
      }
    } catch (e) { row('Razorpay test order', false, e.message); }
  } else {
    info('Razorpay test order', 'skipped (pass --run-razorpay-order; only works with rzp_test_ keys)');
  }
}

async function checkCloudinary() {
  const cloud = process.env.CLOUDINARY_CLOUD_NAME;
  const key = process.env.CLOUDINARY_API_KEY;
  const sec = process.env.CLOUDINARY_API_SECRET;
  const configured = !!(cloud && key && sec);
  row('Cloudinary configured', configured, configured ? `cloud=${cloud} (key/secret hidden)` : 'not fully configured');
  if (configured) {
    try {
      const auth = Buffer.from(`${key}:${sec}`).toString('base64');
      const res = await fetch(`https://api.cloudinary.com/v1_1/${encodeURIComponent(cloud)}/resources/image?max_results=1`, { headers:{ Authorization:`Basic ${auth}` } });
      row('Cloudinary ping', res.ok, `status=${res.status}`);
    } catch (e) { row('Cloudinary ping', false, e.message); }
  }
}

async function checkApiAndCors() {
  try {
    const h = await fetch(`${API_URL}/healthz`);
    row('Backend /healthz', h.ok, `status=${h.status}`);
  } catch (e) { row('Backend /healthz', false, e.message); }
  try {
    const s = await fetch(`${API_URL}/api/status`);
    row('Backend /api/status', s.ok, `status=${s.status}`);
  } catch (e) { row('Backend /api/status', false, e.message); }
  try {
    const r = await fetch(`${API_URL}/api/courses`, { headers: { Origin: SITE_URL } });
    const acao = r.headers.get('access-control-allow-origin');
    row('CORS allows site origin', acao === SITE_URL, `origin=${SITE_URL} acao=${acao || '(none)'} status=${r.status}`);
  } catch (e) { row('CORS allows site origin', false, e.message); }
  try {
    const r = await fetch(`${API_URL}/api/courses`, { method:'OPTIONS', headers: { Origin: SITE_URL, 'Access-Control-Request-Method': 'GET' } });
    row('CORS preflight', r.status === 204 || r.status === 200, `status=${r.status}`);
  } catch (e) { row('CORS preflight', false, e.message); }
  try {
    const r = await fetch(`${API_URL}/api/reports/daily/run`, { method:'POST', headers:{ 'content-type':'application/json' }, body:'{}' });
    row('Cron route rejects without secret', r.status === 401, `status=${r.status} (expected 401)`);
  } catch (e) { row('Cron route rejects without secret', false, e.message); }
}

async function main() {
  console.log('EV Academy integration verification');
  console.log(`API_URL=${API_URL}`);
  console.log(`SITE_URL=${SITE_URL}`);
  console.log('');
  await checkDb();
  console.log('');
  await checkMail();
  console.log('');
  await checkRazorpay();
  console.log('');
  await checkCloudinary();
  console.log('');
  await checkApiAndCors();
  console.log('');
  const passed = rows.filter(r=>r.ok).length;
  const failed = rows.filter(r=>!r.ok).length;
  console.log(`SUMMARY: ${passed} passed, ${failed} failed, ${rows.length} checks`);
  if (failed) process.exit(1);
}

main().catch(e => { console.error(e); process.exit(1); });
