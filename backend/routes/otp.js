// Email one-time-code (OTP) login for the EV Academy mobile app.
//
//   POST /api/auth/send-otp    { email }        -> emails a 4-digit code
//   POST /api/auth/verify-otp  { email, code }  -> { token, user, isNewUser }
//
// Rules: 4-digit code, stored only as a keyed hash, valid 5 minutes, at most 5 wrong
// attempts per code, 30-second resend cooldown, and IP rate limits (see app.js).
// The JWT has the same format as the web login (see makeToken in routes/auth.js).
//
// This file is separate from routes/auth.js on purpose: the web auth routes are unchanged.
//
// Codes are kept in memory (they live 5 minutes). If the server restarts, the person
// simply taps "Resend". For several server instances, move this Map to a shared store.
const express = require('express');
const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../db');
const { sendMail } = require('../mailer');

const router = express.Router();

const CODE_TTL_MS = 5 * 60 * 1000;
const RESEND_COOLDOWN_MS = 30 * 1000;
const MAX_ATTEMPTS = 5;
const MAX_SENDS_PER_WINDOW = 5;
const SEND_WINDOW_MS = 15 * 60 * 1000;

// email -> { hash, expiresAt, attempts, lastSentAt, windowStart, sends }
const codes = new Map();

const secret = () => process.env.JWT_SECRET || 'dev-secret';

// Same payload and lifetime as the web login
function makeToken(user) {
  return jwt.sign(
    { id: user.id, role: user.role, name: user.name },
    secret(),
    { expiresIn: '7d' }
  );
}

function publicUser(user) {
  return { id: user.id, name: user.name, email: user.email, role: user.role, emailVerified: user.emailVerified !== false };
}

function sanitizeAcquisition(body, defaultChannel) {
  const a = body && body.acquisition;
  const clean = (v, max = 120) => String(v || '').trim().slice(0, max);
  if (!a || typeof a !== 'object') return { channel: defaultChannel, capturedAt: new Date().toISOString() };
  const source = clean(a.source, 120);
  const medium = clean(a.medium, 120);
  const campaign = clean(a.campaign, 120);
  const content = clean(a.content, 120);
  const term = clean(a.term, 120);
  const referrerHost = clean(a.referrerHost, 120);
  const landingPath = clean(a.landingPath, 200);
  const channel = a.channel === 'web' ? 'web' : defaultChannel;
  const hasAny = [source, medium, campaign, content, term, referrerHost, landingPath].some(Boolean);
  if (!hasAny) return { channel, capturedAt: new Date().toISOString() };
  return { source, medium, campaign, content, term, referrerHost, landingPath, channel, capturedAt: new Date().toISOString() };
}

// Keyed hash: a leaked hash of a 4-digit code cannot be brute-forced without the server secret
function hashCode(email, code) {
  return crypto.createHmac('sha256', secret()).update(`${email}:${code}`).digest('hex');
}

function sameHash(a, b) {
  const x = Buffer.from(a, 'hex');
  const y = Buffer.from(b, 'hex');
  return x.length === y.length && crypto.timingSafeEqual(x, y);
}

function sweep(now) {
  for (const [email, entry] of codes) {
    if (now > entry.expiresAt && now - entry.lastSentAt > SEND_WINDOW_MS) codes.delete(email);
  }
}

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

function otpEmail(code) {
  return {
    subject: 'Your EV Academy sign-in code',
    text: `Your EV Academy code is ${code}.\n\nIt works for 5 minutes. If you did not ask for it, you can ignore this email.`,
    html: `<div style="font-family:Arial,sans-serif;max-width:420px;margin:auto;padding:24px;border-radius:16px;background:#111;color:#fff">
      <h2 style="margin:0 0 12px;color:#fff">EV Academy</h2>
      <p style="color:#bbb;margin:0 0 20px">Use this code to sign in:</p>
      <p style="font-size:34px;letter-spacing:12px;font-weight:bold;margin:0 0 20px;color:#3b6bff">${esc(code)}</p>
      <p style="color:#888;font-size:13px;margin:0">It works for 5 minutes. If you did not ask for it, you can ignore this email.</p></div>`
  };
}

// POST /api/auth/send-otp
router.post('/send-otp', async (req, res) => {
  const email = String(req.body.email || '').trim().toLowerCase();
  if (!/^\S+@\S+\.\S+$/.test(email) || email.length > 254) {
    return res.status(400).json({ error: 'Please enter a valid email address' });
  }

  const now = Date.now();
  sweep(now);
  let entry = codes.get(email);

  if (entry && now - entry.lastSentAt < RESEND_COOLDOWN_MS) {
    const wait = Math.ceil((RESEND_COOLDOWN_MS - (now - entry.lastSentAt)) / 1000);
    return res.status(429).json({ error: `Please wait ${wait} seconds before asking for a new code`, retryAfter: wait });
  }

  if (!entry || now - entry.windowStart > SEND_WINDOW_MS) {
    entry = { hash: '', expiresAt: 0, attempts: 0, lastSentAt: 0, windowStart: now, sends: 0 };
  }
  if (entry.sends >= MAX_SENDS_PER_WINDOW) {
    return res.status(429).json({ error: 'Too many codes requested. Please try again in a few minutes.' });
  }

  // The answer is identical whether or not an account exists, so this cannot be used to find accounts.
  const user = db.read().users.find(u => u.email === email);
  const respond = () => res.json({ ok: true, expiresIn: CODE_TTL_MS / 1000, resendIn: RESEND_COOLDOWN_MS / 1000 });

  if (user && user.disabled) {
    entry.lastSentAt = now;
    entry.sends += 1;
    codes.set(email, entry);
    return respond();
  }

  const code = String(crypto.randomInt(0, 10000)).padStart(4, '0');
  entry.hash = hashCode(email, code);
  entry.expiresAt = now + CODE_TTL_MS;
  entry.attempts = 0;
  entry.lastSentAt = now;
  entry.sends += 1;
  codes.set(email, entry);

  const mail = otpEmail(code);
  sendMail({ to: email, ...mail }).catch(err => console.error('OTP email failed:', err.message));
  respond();
});

// POST /api/auth/verify-otp
router.post('/verify-otp', (req, res) => {
  const email = String(req.body.email || '').trim().toLowerCase();
  const code = String(req.body.code || '').trim();

  if (!/^\S+@\S+\.\S+$/.test(email) || !/^\d{4}$/.test(code)) {
    return res.status(400).json({ error: 'Enter the 4-digit code from your email' });
  }

  const now = Date.now();
  const entry = codes.get(email);
  if (!entry || !entry.hash || now > entry.expiresAt) {
    codes.delete(email);
    return res.status(400).json({ error: 'This code has expired. Please request a new one.' });
  }
  if (entry.attempts >= MAX_ATTEMPTS) {
    codes.delete(email);
    return res.status(429).json({ error: 'Too many wrong attempts. Please request a new code.' });
  }

  if (!sameHash(entry.hash, hashCode(email, code))) {
    entry.attempts += 1;
    if (entry.attempts >= MAX_ATTEMPTS) {
      codes.delete(email);
      return res.status(429).json({ error: 'Too many wrong attempts. Please request a new code.' });
    }
    return res.status(400).json({ error: 'That code is not correct', attemptsLeft: MAX_ATTEMPTS - entry.attempts });
  }

  // Correct code: it can be used only once
  codes.delete(email);

  const data = db.read();
  let user = data.users.find(u => u.email === email);
  let isNewUser = false;

  if (user && user.disabled) {
    return res.status(403).json({ error: 'This account has been disabled. Please contact the school.' });
  }

  if (!user) {
    // First sign-in with this email creates a student account.
    // The random password is never shown; the person can set one later with "Forgot password" on the website.
    const local = email.split('@')[0].replace(/[._-]+/g, ' ').trim();
    const name = (local ? local.replace(/\b\w/g, c => c.toUpperCase()) : 'Student').slice(0, 80);
    user = {
      id: 'u-' + crypto.randomBytes(4).toString('hex'),
      name,
      email,
      passwordHash: bcrypt.hashSync(crypto.randomBytes(24).toString('hex'), 10),
      role: 'student',
      emailVerified: true,
      createdAt: new Date().toISOString(),
      acquisition: sanitizeAcquisition(req.body, 'mobile_app')
    };
    data.users.push(user);
    db.write(data);
    isNewUser = true;
  } else if (user.emailVerified === false) {
    // Receiving the code proves the person owns this inbox
    user.emailVerified = true;
    db.write(data);
  }

  res.json({ token: makeToken(user), user: publicUser(user), isNewUser });
});

module.exports = router;
module.exports._codes = codes; // exposed for tests only
