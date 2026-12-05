// Run with: npm test
// Tests for the mobile app's email one-time-code login.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const jwt = require('jsonwebtoken');

process.env.DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'ev-otp-test-'));
process.env.JWT_SECRET = 'test-jwt-secret';
process.env.CERT_SECRET = 'test-cert-secret';
process.env.ADMIN_PASSWORD = 'AdminPass123';
process.env.OTP_SEND_LIMIT = '1000';
process.env.OTP_VERIFY_LIMIT = '1000';

require('../config');
// Never use real mail or payment keys from backend/.env in tests
for (const key of ['RAZORPAY_KEY_ID', 'RAZORPAY_KEY_SECRET', 'BREVO_API_KEY', 'RESEND_API_KEY', 'CONTACT_EMAIL', 'MAIL_FROM_EMAIL']) {
  delete process.env[key];
}
process.env.OTP_SEND_LIMIT = '1000';
process.env.OTP_VERIFY_LIMIT = '1000';

const db = require('../db');
const { createApp } = require('../app');
const { outbox } = require('../mailer');
const otp = require('../routes/otp');

let server;
let base;

async function call(method, url, body, token) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = 'Bearer ' + token;
  const response = await fetch(base + url, { method, headers, body: body ? JSON.stringify(body) : undefined });
  return { status: response.status, data: await response.json() };
}

const lastCode = email => outbox.filter(m => m.to === email).pop().text.match(/code is (\d{4})/)[1];
const wrongCode = code => (code === '0000' ? '1111' : '0000');
// Lets a test send again without waiting 30 seconds
const skipCooldown = email => { otp._codes.get(email).lastSentAt -= 31 * 1000; };

test.before(async () => {
  await db.init();
  server = createApp().listen(0);
  base = 'http://127.0.0.1:' + server.address().port;
});
test.after(() => server.close());

test('send-otp rejects a bad email', async () => {
  const r = await call('POST', '/api/auth/send-otp', { email: 'nope' });
  assert.equal(r.status, 400);
});

test('new email: send, verify, account created, JWT matches the web format', async () => {
  const email = 'new.student@test.com';
  const sent = await call('POST', '/api/auth/send-otp', { email });
  assert.equal(sent.status, 200);
  assert.equal(sent.data.expiresIn, 300);
  assert.equal(sent.data.resendIn, 30);

  const code = lastCode(email);
  const ok = await call('POST', '/api/auth/verify-otp', { email, code });
  assert.equal(ok.status, 200);
  assert.equal(ok.data.isNewUser, true);
  assert.equal(ok.data.user.email, email);
  assert.equal(ok.data.user.role, 'student');
  assert.equal(ok.data.user.emailVerified, true);

  const payload = jwt.verify(ok.data.token, 'test-jwt-secret');
  assert.deepEqual(Object.keys(payload).sort(), ['exp', 'iat', 'id', 'name', 'role']);
  assert.equal(payload.exp - payload.iat, 7 * 24 * 60 * 60);

  // The token works on a protected web route
  const me = await call('GET', '/api/auth/me', null, ok.data.token);
  assert.equal(me.status, 200);
  assert.equal(me.data.user.email, email);

  // A code works only once
  const again = await call('POST', '/api/auth/verify-otp', { email, code });
  assert.equal(again.status, 400);
});

test('existing web account can sign in with a code and keeps its role', async () => {
  const reg = await call('POST', '/api/auth/register', { name: 'Rita Web', email: 'rita.web@test.com', password: 'Password123' });
  assert.equal(reg.status, 201);
  await call('POST', '/api/auth/send-otp', { email: 'rita.web@test.com' });
  const ok = await call('POST', '/api/auth/verify-otp', { email: 'rita.web@test.com', code: lastCode('rita.web@test.com') });
  assert.equal(ok.status, 200);
  assert.equal(ok.data.isNewUser, false);
  assert.equal(ok.data.user.name, 'Rita Web');
  // Web password login still works
  const web = await call('POST', '/api/auth/login', { email: 'rita.web@test.com', password: 'Password123' });
  assert.equal(web.status, 200);
});

test('code is stored hashed, never in plain text', async () => {
  const email = 'hash.check@test.com';
  await call('POST', '/api/auth/send-otp', { email });
  const code = lastCode(email);
  const entry = otp._codes.get(email);
  assert.match(entry.hash, /^[0-9a-f]{64}$/);
  assert.ok(!JSON.stringify(entry).includes(`"${code}"`));
});

test('resend cooldown is 30 seconds', async () => {
  const email = 'cooldown@test.com';
  assert.equal((await call('POST', '/api/auth/send-otp', { email })).status, 200);
  const second = await call('POST', '/api/auth/send-otp', { email });
  assert.equal(second.status, 429);
  assert.ok(second.data.retryAfter > 0 && second.data.retryAfter <= 30);
});

test('a code stops working after 5 wrong attempts, even if the right code follows', async () => {
  const email = 'attempts@test.com';
  await call('POST', '/api/auth/send-otp', { email });
  const code = lastCode(email);
  for (let i = 1; i <= 4; i++) {
    const r = await call('POST', '/api/auth/verify-otp', { email, code: wrongCode(code) });
    assert.equal(r.status, 400);
    assert.equal(r.data.attemptsLeft, 5 - i);
  }
  const fifth = await call('POST', '/api/auth/verify-otp', { email, code: wrongCode(code) });
  assert.equal(fifth.status, 429);
  const right = await call('POST', '/api/auth/verify-otp', { email, code });
  assert.equal(right.status, 400, 'the locked code cannot be used any more');
});

test('a new code replaces the old one and resets attempts', async () => {
  const email = 'replace@test.com';
  await call('POST', '/api/auth/send-otp', { email });
  const first = lastCode(email);
  await call('POST', '/api/auth/verify-otp', { email, code: wrongCode(first) });
  skipCooldown(email);
  await call('POST', '/api/auth/send-otp', { email });
  assert.equal(otp._codes.get(email).attempts, 0);
  const second = lastCode(email);
  const ok = await call('POST', '/api/auth/verify-otp', { email, code: second });
  assert.equal(ok.status, 200);
});

test('codes expire after 5 minutes', async () => {
  const email = 'expiry@test.com';
  await call('POST', '/api/auth/send-otp', { email });
  const code = lastCode(email);
  otp._codes.get(email).expiresAt = Date.now() - 1;
  const r = await call('POST', '/api/auth/verify-otp', { email, code });
  assert.equal(r.status, 400);
  assert.match(r.data.error, /expired/i);
});

test('verify-otp validates the code format', async () => {
  const r = await call('POST', '/api/auth/verify-otp', { email: 'x@test.com', code: '12' });
  assert.equal(r.status, 400);
});

test('disabled accounts get the same reply but no email and no token', async () => {
  const email = 'disabled@test.com';
  await call('POST', '/api/auth/register', { name: 'Dee', email, password: 'Password123' });
  const d = db.read();
  d.users.find(u => u.email === email).disabled = true;
  db.write(d);
  const before = outbox.filter(m => m.to === email).length;
  const sent = await call('POST', '/api/auth/send-otp', { email });
  assert.equal(sent.status, 200);
  assert.equal(outbox.filter(m => m.to === email && /sign-in code/.test(m.subject)).length, 0);
  assert.equal(outbox.filter(m => m.to === email).length, before);
  const r = await call('POST', '/api/auth/verify-otp', { email, code: '1234' });
  assert.notEqual(r.status, 200);
});

test('no more than 5 codes per email in 15 minutes', async () => {
  const email = 'burst@test.com';
  for (let i = 0; i < 5; i++) {
    const r = await call('POST', '/api/auth/send-otp', { email });
    assert.equal(r.status, 200);
    skipCooldown(email);
  }
  const sixth = await call('POST', '/api/auth/send-otp', { email });
  assert.equal(sixth.status, 429);
});
