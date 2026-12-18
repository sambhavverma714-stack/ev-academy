const express = require('express');
const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const db = require('../db');
const { authRequired } = require('../middleware/auth');
const { rateLimit } = require('../middleware/rateLimit');
const { STAFF_ROLES, hasPermission } = require('../middleware/permissions');
const { makeId, nowIso, cleanString, audit } = require('../cms');

const router = express.Router();
router.use(authRequired);
router.use(rateLimit({ windowMs: 15 * 60 * 1000, max: 100 }));

function adminOnly(req, res, next) {
  if (req.user?.role !== 'admin') return res.status(403).json({ error: 'Admins only' });
  next();
}

router.get('/', adminOnly, (req, res) => {
  const data = db.read();
  const staff = data.users
    .filter(u => STAFF_ROLES.includes(u.role))
    .map(u => ({ id: u.id, name: u.name, email: u.email, role: u.role, disabled: !!u.disabled, createdAt: u.createdAt || null }));
  res.json({ staff });
});

router.post('/', adminOnly, (req, res) => {
  const data = db.read();
  const name = cleanString(req.body?.name, 120);
  const email = cleanString(req.body?.email, 120).toLowerCase();
  const role = cleanString(req.body?.role, 30);
  if (!name || name.length < 2) return res.status(400).json({ error: 'Name is required.' });
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return res.status(400).json({ error: 'A valid email is required.' });
  if (!['editor','hr','support','admin'].includes(role)) return res.status(400).json({ error: 'Invalid role.' });
  if (data.users.some(u => u.email.toLowerCase() === email)) return res.status(409).json({ error: 'A user with this email already exists.' });

  const tempPassword = crypto.randomBytes(9).toString('base64url');
  const user = {
    id: makeId('u'),
    name,
    email,
    passwordHash: bcrypt.hashSync(tempPassword, 10),
    role,
    createdAt: nowIso(),
    emailVerified: true,
    mustChangePassword: true,
    disabled: false,
  };
  data.users.push(user);
  audit(data, { actor: req.user, action: 'create', collection: 'staff', entityId: user.id, summary: `Created staff account (${role})` });
  db.write(data);
  res.status(201).json({ user: { id: user.id, name: user.name, email: user.email, role: user.role, disabled: false, createdAt: user.createdAt }, temporaryPassword: tempPassword });
});

router.patch('/:id', adminOnly, (req, res) => {
  const data = db.read();
  const user = data.users.find(u => u.id === req.params.id);
  if (!user) return res.status(404).json({ error: 'User not found.' });
  if (!STAFF_ROLES.includes(user.role) && req.body?.role && !STAFF_ROLES.includes(req.body.role)) {
    // don't turn students into staff via this endpoint accidentally
  }
  if (user.id === req.user.id && req.body?.disabled) return res.status(400).json({ error: 'You cannot disable your own account.' });

  if (req.body?.role !== undefined) {
    const role = cleanString(req.body.role, 30);
    if (!STAFF_ROLES.includes(role)) return res.status(400).json({ error: 'Invalid role.' });
    // prevent demoting the last admin
    if (user.role === 'admin' && role !== 'admin') {
      const adminCount = data.users.filter(u => u.role === 'admin' && !u.disabled).length;
      if (adminCount <= 1) return res.status(400).json({ error: 'Cannot demote the last admin.' });
    }
    user.role = role;
  }
  if (req.body?.disabled !== undefined) {
    user.disabled = !!req.body.disabled;
  }
  if (req.body?.name !== undefined) {
    const name = cleanString(req.body.name, 120);
    if (name.length >= 2) user.name = name;
  }
  audit(data, { actor: req.user, action: 'update', collection: 'staff', entityId: user.id, summary: `Updated staff account (${user.role}${user.disabled ? ', disabled' : ''})` });
  db.write(data);
  res.json({ user: { id: user.id, name: user.name, email: user.email, role: user.role, disabled: !!user.disabled, createdAt: user.createdAt || null } });
});

module.exports = router;
