const express = require('express');
const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../db');
const { authRequired } = require('../middleware/auth');
const { rateLimit } = require('../middleware/rateLimit');
const { sendMail, verificationEmail, appUrl } = require('../mailer');

const router = express.Router();

function makeToken(user) {
  return jwt.sign(
    { id: user.id, role: user.role, name: user.name },
    process.env.JWT_SECRET || 'dev-secret',
    { expiresIn: '7d' }
  );
}

function publicUser(user) {
  return { id: user.id, name: user.name, email: user.email, role: user.role, emailVerified: user.emailVerified !== false };
}

function sanitizeAcquisition(body) {
  const a = body && body.acquisition;
  if (!a || typeof a !== 'object') return null;
  const clean = (v, max = 120) => String(v || '').trim().slice(0, max);
  const source = clean(a.source, 120);
  const medium = clean(a.medium, 120);
  const campaign = clean(a.campaign, 120);
  const content = clean(a.content, 120);
  const term = clean(a.term, 120);
  const referrerHost = clean(a.referrerHost, 120);
  const landingPath = clean(a.landingPath, 200);
  const channel = a.channel === 'mobile_app' ? 'mobile_app' : 'web';
  const hasAny = [source, medium, campaign, content, term, referrerHost, landingPath].some(Boolean);
  if (!hasAny) return { channel, capturedAt: new Date().toISOString() };
  return { source, medium, campaign, content, term, referrerHost, landingPath, channel, capturedAt: new Date().toISOString() };
}

const hashToken = t => crypto.createHash('sha256').update(t).digest('hex');

// Creates a one-time token (valid 24 hours). Only its hash is stored, never the token itself.
function issueVerification(user) {
  const token = crypto.randomBytes(32).toString('hex');
  user.verifyTokenHash = hashToken(token);
  user.verifyExpires = Date.now() + 24 * 60 * 60 * 1000;
  user.verifyLastSentAt = Date.now();
  return token;
}

function mailVerification(user, token) {
  const mail = verificationEmail(user.name, `${appUrl()}/auth/verify-email?token=${token}`);
  sendMail({ to: user.email, ...mail }).catch(err => console.error('Email failed:', err.message));
}

// POST /api/auth/register
router.post('/register', async (req, res) => {
  const name = String(req.body.name || '').trim();
  const email = String(req.body.email || '').trim().toLowerCase();
  const password = String(req.body.password || '');

  if (!name || !email || !password) {
    return res.status(400).json({ error: 'Name, email and password are required' });
  }
  if (!/^\S+@\S+\.\S+$/.test(email)) {
    return res.status(400).json({ error: 'Please enter a valid email address' });
  }
  if (password.length < 8) {
    return res.status(400).json({ error: 'Password must be at least 8 characters' });
  }

  const data = db.read();
  if (data.users.some(u => u.email === email)) {
    return res.status(409).json({ error: 'An account with this email already exists' });
  }

  const user = {
    id: 'u-' + crypto.randomBytes(4).toString('hex'),
    name,
    email,
    passwordHash: bcrypt.hashSync(password, 10),
    role: 'student',
    emailVerified: false,
    createdAt: new Date().toISOString()
  };
  const acquisition = sanitizeAcquisition(req.body);
  if (acquisition) user.acquisition = acquisition;
  const verifyToken = issueVerification(user);

  data.users.push(user);
  db.write(data);
  await db.flush();
  mailVerification(user, verifyToken);

  res.status(201).json({ token: makeToken(user), user: publicUser(user) });
});

// POST /api/auth/verify-email  { token }
router.post('/verify-email', rateLimit({ windowMs: 15 * 60 * 1000, max: 30 }), async(req, res) => {
  const token = String(req.body.token || '').trim().toLowerCase();
  if (!/^[0-9a-f]{64}$/.test(token)) return res.status(400).json({ error: 'This verification link is not valid.' });
  const data = db.read();
  const user = data.users.find(u => u.verifyTokenHash && u.verifyTokenHash === hashToken(token));
  if (!user) return res.status(400).json({ error: 'This link is invalid or has already been used. Request a new one from your account.' });
  if (Date.now() > user.verifyExpires) return res.status(400).json({ error: 'This link has expired. Request a new one from your account.' });
  user.emailVerified = true;
  delete user.verifyTokenHash;
  delete user.verifyExpires;
  db.write(data);
  res.json({ ok: true, user: publicUser(user) });
});

// POST /api/auth/resend-verification  (signed-in students, one email per minute)
router.post('/resend-verification', authRequired, async(req, res) => {
  const data = db.read();
  const user = data.users.find(u => u.id === req.user.id);
  if (!user) return res.status(404).json({ error: 'Account not found' });
  if (user.emailVerified !== false) return res.json({ ok: true, alreadyVerified: true });
  const wait = 60000 - (Date.now() - (user.verifyLastSentAt || 0));
  if (wait > 0) return res.status(429).json({ error: `Please wait ${Math.ceil(wait / 1000)} seconds before asking for another email.` });
  const token = issueVerification(user);
  db.write(data);
  mailVerification(user, token);
  res.json({ ok: true });
});

// POST /api/auth/reset-password  { token, password }
router.post('/reset-password', rateLimit({ windowMs: 15 * 60 * 1000, max: 20 }), (req, res) => {
  const token = String(req.body.token || '');
  const password = String(req.body.password || '');
  if (password.length < 8) return res.status(400).json({ error: 'Password must be at least 8 characters' });
  if (!/^[0-9a-f]{64}$/.test(token)) return res.status(400).json({ error: 'This reset link is not valid.' });
  const data = db.read();
  const user = data.users.find(u => u.resetTokenHash && u.resetTokenHash === hashToken(token));
  if (!user || Date.now() > user.resetExpires) return res.status(400).json({ error: 'This link is invalid, expired or already used. Please request a new one.' });
  user.passwordHash = bcrypt.hashSync(password, 10);
  user.emailVerified = true; // they received an email at this address
  delete user.resetTokenHash;
  delete user.resetExpires;
  // Invalidate any pending email verification token too (password was just set by email owner).
  delete user.verifyTokenHash;
  delete user.verifyExpires;
  db.write(data);
  const { sendMail } = require('../mailer');
  sendMail({
    to: user.email,
    subject: 'Your EV Academy password was changed',
    text: `Hello ${user.name},\n\nYour EV Academy password was changed. If you did not do this, contact support immediately.\n`,
    html: `<div style="font-family:Arial,sans-serif;max-width:480px;margin:auto;padding:24px;border:1px solid #d9e4e1;border-radius:12px"><h2 style="color:#0d7a70;margin-top:0">EV Academy</h2><p>Hello ${String(user.name).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]))},</p><p>Your password was changed successfully.</p><p style="color:#526662;font-size:13px">If you did not do this, contact support immediately.</p></div>`
  }).catch(() => {});
  res.json({ ok: true });
});

// POST /api/auth/login
router.post('/login', (req, res) => {
  const email = String(req.body.email || '').trim().toLowerCase();
  const password = String(req.body.password || '');

  const user = db.read().users.find(u => u.email === email);
  if (!user || !bcrypt.compareSync(password, user.passwordHash)) {
    return res.status(401).json({ error: 'Incorrect email or password' });
  }
  if (user.disabled) {
    return res.status(403).json({ error: 'This account has been disabled. Please contact the school.' });
  }

  res.json({ token: makeToken(user), user: publicUser(user) });
});

// GET /api/auth/me
router.get('/me', authRequired, (req, res) => {
  res.json({ user: req.user });
});

// POST /api/auth/change-password   Body: { currentPassword, newPassword }
router.post('/change-password', authRequired, (req, res) => {
  const currentPassword = String(req.body.currentPassword || '');
  const newPassword = String(req.body.newPassword || '');

  const data = db.read();
  const user = data.users.find(u => u.id === req.user.id);
  if (!bcrypt.compareSync(currentPassword, user.passwordHash)) {
    return res.status(400).json({ error: 'Your current password is not correct' });
  }
  if (newPassword.length < 8) {
    return res.status(400).json({ error: 'The new password must be at least 8 characters' });
  }
  user.passwordHash = bcrypt.hashSync(newPassword, 10);
  // Invalidate any outstanding password reset link after a password change.
  delete user.resetTokenHash;
  delete user.resetExpires;
  db.write(data);
  res.json({ message: 'Password changed' });
});

// PATCH /api/auth/profile   Body: { name }
// Certificates already issued keep the name they were signed with.
router.patch('/profile', authRequired, (req, res) => {
  const name = String(req.body.name || '').trim().slice(0, 80);
  if (name.length < 2) {
    return res.status(400).json({ error: 'Please enter your full name' });
  }
  const data = db.read();
  const user = data.users.find(u => u.id === req.user.id);
  user.name = name;
  db.write(data);
  res.json({ user: publicUser(user) });
});

module.exports = router;