const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const crypto = require('crypto');

process.env.DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'ev-sec-test-'));
process.env.JWT_SECRET = 'test-jwt-secret';
process.env.CERT_SECRET = 'test-cert-secret';
process.env.ADMIN_PASSWORD = 'AdminPass123';
process.env.REGISTER_LIMIT = '100';
process.env.OTP_SEND_LIMIT = '1000';
process.env.OTP_VERIFY_LIMIT = '1000';
delete process.env.RAZORPAY_KEY_ID;
delete process.env.RAZORPAY_KEY_SECRET;

require('../config');
for (const key of ['RAZORPAY_KEY_ID', 'RAZORPAY_KEY_SECRET', 'BREVO_API_KEY', 'RESEND_API_KEY', 'CONTACT_EMAIL', 'MAIL_FROM_EMAIL']) delete process.env[key];
const db = require('../db');
const { createApp } = require('../app');
const { outbox } = require('../mailer');

let server;
let base;
let adminToken;

async function call(method, url, body, token) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = 'Bearer ' + token;
  const response = await fetch(base + url, { method, headers, body: body ? JSON.stringify(body) : undefined });
  const type = response.headers.get('content-type') || '';
  const data = type.includes('json') ? await response.json() : await response.text();
  return { status: response.status, data, headers: response.headers };
}

async function register(name, email) {
  const r = await call('POST', '/api/auth/register', { name, email, password: 'Password123' });
  assert.equal(r.status, 201);
  // mark verified for login tests
  const d = db.read(); d.users.find(u => u.email === email).emailVerified = true; db.write(d);
  return r.data;
}

test.before(async () => {
  await db.init();
  server = createApp().listen(0);
  base = 'http://127.0.0.1:' + server.address().port;
  const login = await call('POST', '/api/auth/login', { email: 'admin@evschool.com', password: 'AdminPass123' });
  assert.equal(login.status, 200);
  adminToken = login.data.token;
});

test.after(() => server.close());

test('healthz and /api/status return ok', async () => {
  const h = await call('GET', '/healthz');
  assert.equal(h.status, 200);
  assert.equal(h.data.ok, true);
  const s = await call('GET', '/api/status');
  assert.equal(s.status, 200);
  assert.equal(s.data.ok, true);
  assert.equal(s.data.service, 'ev-academy-api');
});

test('request id is returned and echoed', async () => {
  const res = await fetch(base + '/healthz', { headers: { 'x-request-id': 'test-req-12345' } });
  assert.equal(res.headers.get('x-request-id'), 'test-req-12345');
});

test('password reset flow: token works once, then is invalid; tampered/expired rejected', async () => {
  await register('Reset User', 'reset@test.com');
  // request reset
  const req = await call('POST', '/api/site/password-reset-request', { email: 'reset@test.com' });
  assert.equal(req.status, 200);

  // get token from stored hash? we can't reverse hash; instead read token by generating flow via outbox.
  const mail = outbox.filter(m => m.to === 'reset@test.com' && /reset/i.test(m.subject)).pop();
  assert.ok(mail, 'reset email should be in outbox');
  const m = mail.text.match(/token=([a-f0-9]+)/);
  assert.ok(m, 'reset link should contain token');
  const token = m[1];

  // tampered token
  const bad = await call('POST', '/api/auth/reset-password', { token: 'a'.repeat(64), password: 'NewPass123' });
  assert.equal(bad.status, 400);

  // wrong format
  const bad2 = await call('POST', '/api/auth/reset-password', { token: 'not-hex', password: 'NewPass123' });
  assert.equal(bad2.status, 400);

  // success
  const ok = await call('POST', '/api/auth/reset-password', { token, password: 'NewPass123' });
  assert.equal(ok.status, 200);
  assert.equal(ok.data.ok, true);

  // reuse fails
  const reuse = await call('POST', '/api/auth/reset-password', { token, password: 'Another123' });
  assert.equal(reuse.status, 400);

  // new password works
  const login = await call('POST', '/api/auth/login', { email: 'reset@test.com', password: 'NewPass123' });
  assert.equal(login.status, 200);

  // old password fails
  const old = await call('POST', '/api/auth/login', { email: 'reset@test.com', password: 'Password123' });
  assert.equal(old.status, 401);
});

test('expired reset token is rejected', async () => {
  await register('Expire User', 'expire@test.com');
  await call('POST', '/api/site/password-reset-request', { email: 'expire@test.com' });
  const mail = outbox.filter(m => m.to === 'expire@test.com' && /reset/i.test(m.subject)).pop();
  const token = mail.text.match(/token=([a-f0-9]+)/)[1];
  // expire it
  const d = db.read();
  const u = d.users.find(x => x.email === 'expire@test.com');
  u.resetExpires = Date.now() - 1000;
  db.write(d);
  const r = await call('POST', '/api/auth/reset-password', { token, password: 'NewPass123' });
  assert.equal(r.status, 400);
});

test('change-password invalidates outstanding reset token', async () => {
  await register('Change User', 'change@test.com');
  const login = await call('POST', '/api/auth/login', { email: 'change@test.com', password: 'Password123' });
  const token = login.data.token;
  await call('POST', '/api/site/password-reset-request', { email: 'change@test.com' });
  const mail = outbox.filter(m => m.to === 'change@test.com' && /reset/i.test(m.subject)).pop();
  const resetToken = mail.text.match(/token=([a-f0-9]+)/)[1];
  const cp = await call('POST', '/api/auth/change-password', { currentPassword: 'Password123', newPassword: 'Changed123' }, token);
  assert.equal(cp.status, 200);
  const r = await call('POST', '/api/auth/reset-password', { token: resetToken, password: 'AfterChange123' });
  assert.equal(r.status, 400);
});

test('webhook rejects invalid signature and accepts valid signature idempotently', async () => {
  // set webhook secret
  process.env.RAZORPAY_WEBHOOK_SECRET = 'whsec_test';
  // create a paid-ish order by inserting directly
  const d = db.read();
  const course = d.courses[0];
  const user = d.users.find(u => u.role === 'student');
  const orderId = 'order_test_1';
  d.payments.push({ id: 'p-wh1', userId: user.id, courseId: course.id, amount: course.price, status: 'created', method: 'razorpay', orderId, createdAt: new Date().toISOString() });
  db.write(d);

  const body = JSON.stringify({ event: 'payment.captured', payload: { payment: { entity: { id: 'pay_1', order_id: orderId } } } });
  const bad = await fetch(base + '/api/payments/webhook', { method:'POST', headers:{ 'content-type':'application/json', 'x-razorpay-signature':'bad' }, body });
  assert.equal(bad.status, 400);

  const sig = crypto.createHmac('sha256', 'whsec_test').update(body).digest('hex');
  const ok = await fetch(base + '/api/payments/webhook', { method:'POST', headers:{ 'content-type':'application/json', 'x-razorpay-signature': sig }, body });
  assert.equal(ok.status, 200);
  const okData = await ok.json();
  assert.equal(okData.status, 'paid');

  // replay/idempotent
  const ok2 = await fetch(base + '/api/payments/webhook', { method:'POST', headers:{ 'content-type':'application/json', 'x-razorpay-signature': sig }, body });
  assert.equal(ok2.status, 200);
  const d2 = db.read();
  const paidCount = d2.payments.filter(p => p.orderId === orderId && p.status === 'paid').length;
  assert.equal(paidCount, 1);
});

test('admin system endpoint requires admin and returns status', async () => {
  const no = await call('GET', '/api/admin/system');
  assert.equal(no.status, 401);
  const ok = await call('GET', '/api/admin/system', null, adminToken);
  assert.equal(ok.status, 200);
  assert.equal(ok.data.ok, true);
  assert.equal(ok.data.db.ok, true);
  assert.ok(ok.data.integrations);
});

test('backup status endpoint requires cron secret', async () => {
  process.env.REPORT_CRON_SECRET = 'cron-test';
  const bad = await call('POST', '/api/reports/backup/status', { ok: true, totalDocuments: 1 });
  assert.equal(bad.status, 401);
  const ok = await fetch(base + '/api/reports/backup/status', { method:'POST', headers:{ 'content-type':'application/json', 'x-cron-secret':'cron-test' }, body: JSON.stringify({ ok:true, totalDocuments: 1, collections:{ users: 1 }, checksumSha256: 'abc', encryptedBytes: 10 }) });
  assert.equal(ok.status, 200);
  const sys = await call('GET', '/api/admin/system', null, adminToken);
  assert.equal(sys.data.backup.lastBackup.totalDocuments, 1);
});
